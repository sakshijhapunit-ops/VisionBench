


import os
import base64
import json
from pathlib import Path

import requests
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from backend.evaluation import evaluate_image_question, evaluate_model_results

# =============================================
# ENVIRONMENT CONFIGURATION
# =============================================

ROOT_DIR = Path(__file__).resolve().parent.parent

load_dotenv(ROOT_DIR / ".env")

ACCOUNT_ID = os.getenv("CLOUDFLARE_ACCOUNT_ID")
API_TOKEN = os.getenv("CLOUDFLARE_API_TOKEN")


# Existing FLUX model configuration
MODEL_ID = "@cf/black-forest-labs/flux-1-schnell"

API_URL = (
    f"https://api.cloudflare.com/client/v4/accounts/"
    f"{ACCOUNT_ID}/ai/run/{MODEL_ID}"
)


# New Llama Vision model configuration
VISION_MODEL_ID = "@cf/qwen/qwen3.8-27b"
VISION_API_URL = (
    f"https://api.cloudflare.com/client/v4/accounts/"
    f"{ACCOUNT_ID}/ai/run/{VISION_MODEL_ID}"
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
# REQUEST MODELS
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


class QuestionConfig(BaseModel):

    image_base64: str

    domain: str

    category: str

    question_type: str

    question_count: int = Field(
        default=5,
        ge=1,
        le=20
    )
class EvaluationQuestion(BaseModel):
    question: str
    expected_answer: str


class EvaluationConfig(BaseModel):
    image_base64: str
    questions: list[EvaluationQuestion] = Field(
        min_length=1,
        max_length=20
    )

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
# GENERATE ACTUAL AI IMAGES USING FLUX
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
                print("QWEN RESPONSE:", result)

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


# =============================================
# AI QUESTION GENERATION USING LLAMA VISION
# =============================================

@app.post("/generate-questions")
def generate_questions(data: QuestionConfig):

    if not ACCOUNT_ID or not API_TOKEN:

        raise HTTPException(
            status_code=500,
            detail="Cloudflare credentials are missing."
        )

    if not data.image_base64.strip():

        raise HTTPException(
            status_code=400,
            detail="No image was provided."
        )

    # Prepare image data URI

    image_data = data.image_base64.strip()

    if not image_data.startswith("data:image/"):

        image_data = f"data:image/png;base64,{image_data}"

    prompt = f"""
    You are an expert visual benchmarking question generator.

    Analyze the supplied image carefully.

    Domain: {data.domain}
    Category: {data.category}
    Question type: {data.question_type}

    Generate exactly {data.question_count} distinct questions
    based only on information clearly visible in the image.

    For every question:
    - Provide one concise expected answer.
    - Do not invent objects or details.
    - Keep answers grounded in visible evidence.
    - Match the selected question type.
    - Avoid duplicate questions.

    Return ONLY valid JSON in this format:

    {{
        "questions": [
            {{
                "question": "Question text",
                "expected_answer": "Answer text",
                "question_type": "{data.question_type}"
            }}
        ]
    }}
    """

    headers = {

        "Authorization": f"Bearer {API_TOKEN}",

        "Content-Type": "application/json"
    }

    try:

        response = requests.post(

            VISION_API_URL,

            headers=headers,

            json={

                "messages": [

                    {
                        "role": "user",

                        "content": [

                            {
                                "type": "text",

                                "text": prompt
                            },

                            {
                                "type": "image_url",

                                "image_url": {
                                    "url": image_data
                                }
                            }
                        ]
                    }
                ],

                "max_tokens": 2048,

                "temperature": 0.2
            },

            timeout=120
        )

        if not response.ok:

            raise HTTPException(
                status_code=response.status_code,
                detail=f"Qwen API error: {response.text[:1000]}"
            )

        result = response.json()
        print("QWEN QUESTION RESPONSE:", result)

        model_output = (
            result.get("result", {}).get("response")
            or result.get("response")
            or result.get("result", {}).get("text")
        )

        if not model_output:

            raise ValueError(
                "Qwen returned an empty response."
            )

        model_output = model_output.strip()

        # Remove Markdown code fences if present

        if model_output.startswith("```"):

            model_output = model_output.split("\n", 1)[-1]

            model_output = model_output.rsplit("```", 1)[0]

        parsed_output = json.loads(model_output)

        questions = parsed_output.get("questions", [])

        if not isinstance(questions, list) or not questions:

            raise ValueError(
                "No valid questions were generated."
            )

        questions = questions[:data.question_count]

        for item in questions:

            if not isinstance(item, dict):

                raise ValueError(
                    "Invalid question format."
                )

            if not item.get("question") or not item.get("expected_answer"):

                raise ValueError(
                    "A question or expected answer is missing."
                )

        return {

            "status": "success",

            "domain": data.domain,

            "category": data.category,

            "question_type": data.question_type,

            "question_count": len(questions),

            "answer_status": "AI-generated, not human-verified",

            "questions": questions
        }

    except HTTPException:

        raise

    except requests.exceptions.Timeout:

        raise HTTPException(
            status_code=504,
            detail="Qwen request timed out."
        )

    except requests.exceptions.RequestException:

        raise HTTPException(
            status_code=502,
            detail="Could not connect to Cloudflare Qwen API."
        )

    except (ValueError, json.JSONDecodeError) as error:

        raise HTTPException(
            status_code=502,
            detail=f"Could not process Qwen response: {str(error)}"
        )

# =============================================
# MODEL EVALUATION
# =============================================

@app.post("/evaluate-model")
def evaluate_model(data: EvaluationConfig):

    results = []

    for item in data.questions:

        result = evaluate_image_question(
            data.image_base64,
            item.question,
            item.expected_answer
        )

        if not result.get("success"):
            raise HTTPException(
                status_code=502,
                detail=result.get("error", "Model evaluation failed.")
            )

        results.append(result)

    evaluation = evaluate_model_results(results)

    return {
        "status": "success",
        "model_name": results[0]["model_name"],
        "total_questions": evaluation["total_questions"],
        "exact_matches": evaluation["exact_matches"],
        "accuracy": evaluation["accuracy"],
        "average_similarity": evaluation["average_similarity"],
        "results": evaluation["results"]
    }
