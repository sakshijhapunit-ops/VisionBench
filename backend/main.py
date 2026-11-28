

import os
import base64
from pathlib import Path

import requests
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# =============================================
# ENVIRONMENT CONFIGURATION
# =============================================

ROOT_DIR = Path(__file__).resolve().parent.parent

load_dotenv(ROOT_DIR / ".env")

ACCOUNT_ID = os.getenv("CLOUDFLARE_ACCOUNT_ID")
API_TOKEN = os.getenv("CLOUDFLARE_API_TOKEN")

MODEL_ID = "@cf/black-forest-labs/flux-1-schnell"

API_URL = (
    f"https://api.cloudflare.com/client/v4/accounts/"
    f"{ACCOUNT_ID}/ai/run/{MODEL_ID}"
)


# =============================================
# FASTAPI APP
# =============================================

app = FastAPI(title="VisionBench API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =============================================
# REQUEST MODEL
# =============================================

class ImageConfig(BaseModel):

    domain: str
    category: str

    image_count: int = Field(
        default=1,
        ge=1,
        le=3
    )

    condition: str


# =============================================
# HEALTH CHECK
# =============================================

@app.get("/")
def home():

    return {
        "message": "Welcome to VisionBench API"
    }


@app.get("/health")
def health():

    return {
        "status": "Backend is running successfully"
    }


# =============================================
# IMAGE PROMPT GENERATOR
# =============================================

def create_prompt(data):

    domain = data.domain
    category = data.category
    condition = data.condition

    scene_prompts = {

        "Agriculture": """
        A wide-angle realistic agricultural farm scene.

        Show multiple crop rows, healthy and affected plants,
        surrounding farmland, irrigation systems, soil,
        farm equipment and natural surroundings.

        Include the selected crop or plant subject
        within the complete farm environment.

        Do not create a macro or extreme close-up photograph.
        """,

        "Industrial": """
        A wide-angle realistic industrial factory scene.

        Show machines, manufacturing equipment,
        products, workstations and the complete factory floor.

        Include the selected inspection subject
        within its real industrial environment.

        Avoid extreme close-up photography.
        """,

        "Road & Traffic": """
        A wide-angle realistic road and traffic scene.

        Show a complete road section, multiple vehicles,
        road markings, traffic signs, traffic signals,
        buildings and surrounding environment.

        Capture the scene from a natural street-level view.

        Do not focus on only one vehicle.
        """,

        "Retail": """
        A wide-angle realistic retail store interior.

        Show complete shelves, multiple products,
        price labels, shopping aisles and store surroundings.

        Keep products and shelves visible in context.

        Do not generate a close-up of a single product.
        """,

        "Documents": """
        A realistic top-down photograph of a complete document
        placed on a desk or flat surface.

        Show the entire page, document layout, headings,
        tables, printed text and page edges.

        Keep the complete document inside the frame.
        Do not crop into a small text section.
        """
    }

    condition_prompts = {

        "Normal Lighting":
        "Use clear natural or indoor lighting.",

        "Low Lighting":
        "Show the complete scene in dim lighting while keeping objects visible.",

        "Blur":
        "Apply moderate realistic camera blur to the scene.",

        "Partial Visibility":
        "Partially hide some objects behind realistic obstacles.",

        "Partial Visibility/Occlusion":
        "Partially hide some objects behind realistic obstacles.",

        "Different Backgrounds":
        "Place the subject in a realistic environment with a different background."
    }

    scene = scene_prompts.get(
        domain,
        "A realistic wide-angle environmental scene."
    )

    visual_condition = condition_prompts.get(
        condition,
        "Use realistic visual conditions."
    )

    prompt = f"""
    Create a photorealistic synthetic image
    for an AI visual benchmarking dataset.

    DOMAIN: {domain}

    CATEGORY: {category}

    SCENE DESCRIPTION:
    {scene}

    VISUAL CONDITION:
    {visual_condition}

    IMPORTANT REQUIREMENTS:

    - Use a wide-angle composition.
    - Show the complete surrounding environment.
    - Keep the main subject clearly visible.
    - Use realistic camera perspective.
    - Include multiple relevant objects where appropriate.
    - Avoid extreme close-ups and macro photography.
    - Do not crop the main scene.
    - No captions, watermarks, logos or decorative text.
    """

    return prompt


# =============================================
# GENERATE CONFIGURATION
# =============================================

@app.post("/generate-config")
def generate_config(data: ImageConfig):

    return {

        "status": "Configuration received",

        "domain": data.domain,

        "category": data.category,

        "image_count": data.image_count,

        "condition": data.condition
    }


# =============================================
# GENERATE ACTUAL AI IMAGES
# =============================================

@app.post("/generate-images")
def generate_images(data: ImageConfig):

    if not ACCOUNT_ID or not API_TOKEN:

        raise HTTPException(
            status_code=500,
            detail="Cloudflare credentials are missing. Check your .env file."
        )

    generated_images = []

    prompt = create_prompt(data)

    headers = {

        "Authorization": f"Bearer {API_TOKEN}",

        "Content-Type": "application/json"
    }

    for index in range(data.image_count):

        try:

            response = requests.post(

                API_URL,

                headers=headers,

                json={
                    "prompt": prompt
                },

                timeout=180
            )

            if not response.ok:

                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Cloudflare API error: {response.text[:1000]}"
                )

            content_type = response.headers.get(
                "content-type",
                ""
            )

            # Cloudflare may return raw image bytes
            # or JSON containing a Base64 image.

            if "application/json" in content_type:

                result = response.json()

                image_base64 = (
                    result.get("result", {}).get("image")
                )

                if not image_base64:

                    raise ValueError(
                        "Cloudflare response did not contain an image."
                    )

            else:

                image_base64 = base64.b64encode(
                    response.content
                ).decode("utf-8")

            data_uri = (
                f"data:image/png;base64,{image_base64}"
            )

            generated_images.append({

                "image_number": index + 1,

                "image_base64": image_base64,

                "data_uri": data_uri
            })

        except HTTPException:

            raise

        except requests.exceptions.Timeout:

            raise HTTPException(
                status_code=504,
                detail="Image generation timed out. Please try again."
            )

        except requests.exceptions.RequestException as error:

            raise HTTPException(
                status_code=502,
                detail=f"Could not connect to Cloudflare: {str(error)}"
            )

        except Exception as error:

            raise HTTPException(
                status_code=500,
                detail=f"Image processing failed: {str(error)}"
            )

    return {

        "status": "success",

        "domain": data.domain,

        "category": data.category,

        "condition": data.condition,

        "image_count": len(generated_images),

        "generated_images": generated_images
    }
