
import os
import base64
import json
import re
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
RESULTS_DIR = ROOT_DIR / "results"
import requests
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.evaluation import evaluate_image_question, evaluate_model_results
from backend.comparison import compare_models
from backend.results_manager import (
    save_results,
    list_saved_results,
    load_results
)


# =============================================
# ENVIRONMENT CONFIGURATION
# =============================================

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")

ACCOUNT_ID = os.getenv("CLOUDFLARE_ACCOUNT_ID")
API_TOKEN = os.getenv("CLOUDFLARE_API_TOKEN")

IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell"
VISION_MODEL = "@cf/meta/llama-3.2-11b-vision-instruct"

BASE_URL = "https://api.cloudflare.com/client/v4/accounts/"


def get_api_url(model):
    if not ACCOUNT_ID:
        return ""
    return f"{BASE_URL}{ACCOUNT_ID}/ai/run/{model}"


IMAGE_API_URL = get_api_url(IMAGE_MODEL)
VISION_API_URL = get_api_url(VISION_MODEL)
QWEN_MODEL_ID = '@cf/qwen/qwen3.8-27b'
QWEN_API_URL = get_api_url(QWEN_MODEL_ID)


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
    image_count: int = Field(default=1, ge=1, le=3)
    condition: str


class AnalyzeImageRequest(BaseModel):
    image_base64: str
    domain: str
    category: str
    condition: str


class EvaluationQuestion(BaseModel):
    question: str
    expected_answer: str


class EvaluationConfig(BaseModel):
    image_base64: str
    questions: list[EvaluationQuestion] = Field(min_length=1, max_length=20)

class QuestionConfig(BaseModel):
    image_base64: str
    domain: str
    category: str
    question_type: str
    question_count: int = Field(default=5, ge=1, le=20)

class EvaluateImageRequest(BaseModel):
    image_base64: str
    question: str
    expected_answer: str


class CompareModelsRequest(BaseModel):
    model_results: dict


class SaveResultsRequest(BaseModel):
    results: dict


# =============================================
# COMMON FUNCTIONS
# =============================================

def get_headers():
    return {
        "Authorization": f"Bearer {API_TOKEN}",
        "Content-Type": "application/json"
    }


def check_credentials():
    if not ACCOUNT_ID or not API_TOKEN:
        raise HTTPException(
            status_code=500,
            detail="Cloudflare credentials missing. Check project .env file."
        )


def extract_image_base64(response):
    content_type = response.headers.get("content-type", "")

    if "application/json" in content_type:
        result = response.json()
        image = result.get("result", {}).get("image")

        if not image:
            raise ValueError("Cloudflare did not return an image.")

        return image

    return base64.b64encode(response.content).decode("utf-8")


def prepare_image(image_input):
    image_input = image_input.strip()
    mime_type = "image/png"

    if image_input.startswith("data:"):
        try:
            image_header, image_input = image_input.split(",", 1)

            if "image/jpeg" in image_header:
                mime_type = "image/jpeg"
            elif "image/webp" in image_header:
                mime_type = "image/webp"
            elif "image/png" in image_header:
                mime_type = "image/png"
            else:
                raise ValueError("Unsupported image format.")

        except ValueError as error:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid image data URI: {str(error)}"
            )

    try:
        decoded_image = base64.b64decode(
            image_input,
            validate=True
        )

        if not decoded_image:
            raise ValueError("Empty image.")

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Invalid image Base64 data."
        )

    return (
        image_input,
        f"data:{mime_type};base64,{image_input}"
    )


# =============================================
# HOME AND HEALTH
# =============================================

@app.get("/")
def home():
    return {
        "message": "Welcome to VisionBench API",
        "status": "running"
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

    scene_prompts = {
        "Agriculture": """
A realistic wide-angle agricultural farm scene.
Show crop rows, plants, irrigation systems,
soil, farm equipment and natural surroundings.
""",

        "Industrial": """
A realistic wide-angle industrial factory scene.
Show machines, manufacturing equipment, products,
workstations and the factory environment.
""",

        "Road & Traffic": """
A realistic wide-angle road and traffic scene.
Show roads, vehicles, road markings,
traffic signs, signals and surroundings.
""",

        "Retail": """
A realistic retail store interior.
Show shelves, products, price labels,
shopping aisles and store surroundings.
""",

        "Documents": """
A realistic top-down photograph of a complete
document placed on a desk.
Show the page, headings, tables and printed text.
"""
    }

    condition_prompts = {
        "Normal Lighting": "Use clear natural or indoor lighting.",
        "Low Lighting": "Use dim lighting while keeping objects visible.",
        "Blur": "Apply moderate realistic camera blur.",
        "Partial Visibility": "Partially hide some objects behind obstacles.",
        "Partial Visibility/Occlusion": "Partially hide some objects behind obstacles.",
        "Different Backgrounds": "Use a different realistic background environment."
    }

    scene = scene_prompts.get(
        data.domain,
        "A realistic wide-angle environmental scene."
    )

    visual_condition = condition_prompts.get(
        data.condition,
        "Use realistic visual conditions."
    )

    return f"""
Create a photorealistic synthetic image
for an AI visual benchmarking dataset.

DOMAIN: {data.domain}

CATEGORY: {data.category}

SCENE DESCRIPTION:
{scene}

VISUAL CONDITION:
{visual_condition}

REQUIREMENTS:
- Use a wide-angle composition.
- Show the surrounding environment.
- Keep the main subject visible.
- Use realistic camera perspective.
- Avoid extreme close-ups.
- No watermarks or logos.
"""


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
# GENERATE AI IMAGES USING FLUX
# =============================================

@app.post("/generate-images")
def generate_images(data: ImageConfig):

    check_credentials()

    generated_images = []
    prompt = create_prompt(data)

    for index in range(data.image_count):
        try:
            response = requests.post(
                IMAGE_API_URL,
                headers=get_headers(),
                json={"prompt": prompt},
                timeout=180
            )

            if not response.ok:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Image API error: {response.text[:1200]}"
                )

            image_base64 = extract_image_base64(response)

            generated_images.append({
                "image_number": index + 1,
                "image_base64": image_base64,
                "data_uri": "data:image/png;base64," + image_base64
            })

        except HTTPException:
            raise

        except requests.exceptions.Timeout:
            raise HTTPException(
                status_code=504,
                detail="Image generation timed out."
            )

        except requests.exceptions.RequestException as error:
            raise HTTPException(
                status_code=502,
                detail=f"Cloudflare connection error: {str(error)}"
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
# EXTRACT QUESTIONS FROM VISION RESPONSE
# =============================================


def extract_questions_from_response(answer):

    if not isinstance(answer, str) or not answer.strip():
        raise ValueError("Vision model returned an empty response.")

    cleaned = re.sub(
        r"```(?:json)?|```",
        "",
        answer,
        flags=re.IGNORECASE
    ).strip()

    # Remove escaped Markdown characters
    cleaned = re.sub(r"\\([*+\-])", r"\1", cleaned)

    required_types = [
        "Object Detection",
        "Object Recognition",
        "Visual Understanding",
        "Counting",
        "Scene Understanding"
    ]

    # Attempt 1: JSON response
    json_match = re.search(
        r"\{[\s\S]*\}",
        cleaned
    )

    if json_match:
        try:
            parsed = json.loads(json_match.group())

            questions = parsed.get("questions", [])

            if isinstance(questions, list) and len(questions) == 5:
                final_questions = []

                for index, item in enumerate(questions):
                    if not isinstance(item, dict):
                        raise ValueError(
                            f"Question {index + 1} has invalid format."
                        )

                    question = str(
                        item.get("question", "")
                    ).strip()

                    expected_answer = str(
                        item.get("expected_answer", "")
                    ).strip()

                    if not question or not expected_answer:
                        raise ValueError(
                            f"Question {index + 1} is incomplete."
                        )

                    final_questions.append({
                        "type": required_types[index],
                        "question": question,
                        "expected_answer": expected_answer
                    })

                return final_questions

        except (json.JSONDecodeError, AttributeError):
            pass

    # Attempt 2: Markdown/plain-text response

    heading_pattern = (
        r"\*{0,2}\s*("
        + "|".join(map(re.escape, required_types))
        + r")\s*\*{0,2}"
    )

    headings = list(re.finditer(
        heading_pattern,
        cleaned,
        flags=re.IGNORECASE
    ))

    extracted = {}

    for index, heading in enumerate(headings):

        question_type = next(
            item for item in required_types
            if item.lower() == heading.group(1).lower()
        )

        start = heading.end()

        end = (
            headings[index + 1].start()
            if index + 1 < len(headings)
            else len(cleaned)
        )

        section = cleaned[start:end].strip()

        answer_match = re.search(
            r"(?:Expected\s+answer|Answer)\s*:\s*",
            section,
            flags=re.IGNORECASE
        )

        if not answer_match:
            continue

        question = section[:answer_match.start()].strip()
        expected_answer = section[answer_match.end():].strip()

        question = re.sub(
            r"^[\s*\-+]+|[\s*]+$",
            "",
            question
        )

        expected_answer = re.sub(
            r"^[\s*\-+]+|[\s*]+$",
            "",
            expected_answer
        )

        if question and expected_answer:
            extracted[question_type] = {
                "type": question_type,
                "question": question,
                "expected_answer": expected_answer
            }

    # Attempt 3: Recover missing headings using answer labels.
    # This handles responses where the final heading is missing.

    if len(extracted) < 5:

        answer_pattern = re.compile(
            r"(?:Expected\s+answer|Answer)\s*:\s*",
            flags=re.IGNORECASE
        )

        answer_matches = list(answer_pattern.finditer(cleaned))

        if len(answer_matches) == 5:

            recovered = []

            for index, match in enumerate(answer_matches):

                previous_end = (
                    answer_matches[index - 1].end()
                    if index > 0
                    else 0
                )

                segment = cleaned[previous_end:match.start()].strip()

                # Remove any question-type heading
                segment = re.sub(
                    heading_pattern,
                    "",
                    segment,
                    flags=re.IGNORECASE
                ).strip()

                segment = re.sub(
                    r"^[\s*\-+]+|[\s*]+$",
                    "",
                    segment
                )

                answer_end = (
                    answer_matches[index + 1].start()
                    if index + 1 < len(answer_matches)
                    else len(cleaned)
                )

                expected_answer = cleaned[
                    match.end():answer_end
                ].strip()

                expected_answer = re.sub(
                    r"^[\s*\-+]+|[\s*]+$",
                    "",
                    expected_answer
                )

                if segment and expected_answer:
                    recovered.append({
                        "type": required_types[index],
                        "question": segment,
                        "expected_answer": expected_answer
                    })

            if len(recovered) == 5:
                return recovered

    # Final validation
    final_questions = []

    for question_type in required_types:

        item = extracted.get(question_type)

        if not item:
            raise ValueError(
                f"Could not extract all 5 questions. "
                f"Found {len(extracted)} valid headings. "
                f"Please retry question generation."
            )

        final_questions.append(item)

    return final_questions





# =============================================
# ANALYZE IMAGE AND GENERATE QUESTIONS
# =============================================

@app.post("/analyze-image")
def analyze_generated_image(data: AnalyzeImageRequest):

    check_credentials()

    if not data.image_base64.strip():
        raise HTTPException(
            status_code=400,
            detail="Image data is missing."
        )

    image_base64, image_data_uri = prepare_image(
        data.image_base64
    )

    prompt = f"""
You are an expert AI visual benchmarking assistant.

Carefully analyse the attached image.

Domain: {data.domain}
Category: {data.category}
Visual condition: {data.condition}

Generate exactly 5 questions based ONLY on
the actual visible contents of the image.

Generate the following question types
in exactly this order:

1. Object Detection
2. Object Recognition
3. Visual Understanding
4. Counting
5. Scene Understanding

RULES:
- Analyse the actual image carefully.
- Do not invent objects or details.
- Answers must be supported by the image.
- If something is unclear, mention uncertainty.
- Keep questions clear and specific.
- Every question must have one expected answer.
- Return valid JSON only.
- Do not include Markdown or explanations.

REQUIRED JSON FORMAT:

{{
    "questions": [
        {{
            "type": "Object Detection",
            "question": "What objects are visible?",
            "expected_answer": "Describe the visible objects."
        }},
        {{
            "type": "Object Recognition",
            "question": "Which object is visible?",
            "expected_answer": "The visible object."
        }},
        {{
            "type": "Visual Understanding",
            "question": "What is happening in the image?",
            "expected_answer": "Describe the visible activity."
        }},
        {{
            "type": "Counting",
            "question": "How many visible objects are there?",
            "expected_answer": "The visible count."
        }},
        {{
            "type": "Scene Understanding",
            "question": "What type of environment is shown?",
            "expected_answer": "Describe the environment."
        }}
    ]
}}
"""

    try:
        payload = {
            "prompt": prompt,
            "image": image_data_uri,
            "max_tokens": 1500,
            "temperature": 0.2
        }

        print(
            "VISION REQUEST:",
            {
                "prompt_present": bool(payload.get("prompt")),
                "image_present": bool(payload.get("image")),
                "image_length": len(image_base64),
                "model": VISION_MODEL
            }
        )

        response = requests.post(
            VISION_API_URL,
            headers=get_headers(),
            json=payload,
            timeout=180
        )

        if not response.ok:
            raise HTTPException(
                status_code=response.status_code,
                detail="Vision API error: " + response.text[:1500]
            )

        result = response.json()

        
        print(
            "CLOUDFLARE VISION STATUS:",
            result.get("success")
        )

        if result.get("success") is False:
            raise ValueError(
                "Cloudflare returned an unsuccessful response: "
                + json.dumps(result.get("errors", []))
            )

        vision_output = result.get("result", {})

        if isinstance(vision_output, dict):
            answer = (
                vision_output.get("response")
                or vision_output.get("description")
                or vision_output.get("text")
                or ""
            )

        elif isinstance(vision_output, str):
            answer = vision_output

        else:
            answer = ""

        print("\n========== FULL VISION ANSWER ==========")
        print(repr(answer))
        print("========================================\n")

        if not answer:
            raise ValueError(
                "Vision model returned an empty response. Check Cloudflare response."
            )

        print("VISION RESPONSE RECEIVED SUCCESSFULLY")
        print("FULL VISION ANSWER:", answer)

        questions = extract_questions_from_response(answer)

        return {
            "status": "success",
            "domain": data.domain,
            "category": data.category,
            "condition": data.condition,
            "questions": questions,
            "question_count": len(questions)
        }

    except HTTPException:
        raise

    except requests.exceptions.Timeout:
        raise HTTPException(
            status_code=504,
            detail="Vision analysis timed out."
        )

    except requests.exceptions.RequestException as error:
        raise HTTPException(
            status_code=502,
            detail=f"Vision API connection error: {str(error)}"
        )

    except (ValueError, TypeError) as error:
        raise HTTPException(
            status_code=502,
            detail=f"Could not process vision response: {str(error)}"
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected analysis error: {str(error)}"
        )


# =============================================
# MODEL EVALUATION ENDPOINT
# =============================================

@app.post("/evaluate-image")
def evaluate_generated_image(data: EvaluateImageRequest):

    check_credentials()

    if not data.image_base64.strip():
        raise HTTPException(
            status_code=400,
            detail="Image data is missing."
        )

    if not data.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Question is missing."
        )

    if not data.expected_answer.strip():
        raise HTTPException(
            status_code=400,
            detail="Expected answer is missing."
        )

    image_base64, image_data_uri = prepare_image(
        data.image_base64
    )

    try:
        evaluation_result = evaluate_image_question(
            image_base64=image_data_uri,
            question=data.question,
            expected_answer=data.expected_answer
        )

        if not evaluation_result.get("success"):
            raise HTTPException(
                status_code=502,
                detail=evaluation_result.get(
                    "error",
                    "Model evaluation failed."
                )
            )

        saved_result = save_results({
            "type": "image_evaluation",
            "evaluation": evaluation_result
        })

        if not saved_result.get("success"):
            raise HTTPException(
                status_code=500,
                detail=saved_result.get("error", "Could not save evaluation.")
            )

        return {
            "status": "success",
            "message": "Image evaluation completed.",
            "evaluation": evaluation_result,
            "saved_result": saved_result
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Evaluation failed: {str(error)}"
        )


# =============================================
# MODEL COMPARISON ENDPOINT
# =============================================

@app.post("/compare-models")
def compare_models_endpoint(data: CompareModelsRequest):

    try:
        result = compare_models(data.model_results)

        saved_result = save_results({
            "type": "model_comparison",
            "comparison": result
        })

        if not saved_result.get("success"):
            raise HTTPException(
                status_code=500,
                detail=saved_result.get("error", "Could not save comparison.")
            )

        return {
            "status": "success",
            "message": "Model comparison completed.",
            "comparison": result,
            "saved_result": saved_result
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Comparison failed: {str(error)}"
        )


# =============================================
# MANUAL SAVE RESULTS ENDPOINT
# =============================================

@app.post("/save-results")
def save_evaluation_results(data: SaveResultsRequest):

    try:
        result = save_results(data.results)

        if not result.get("success"):
            raise HTTPException(
                status_code=500,
                detail=result.get("error", "Could not save results.")
            )

        return {
            "status": "success",
            "message": "Evaluation results saved successfully.",
            "file": result.get("file")
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Saving results failed: {str(error)}"
        )


# =============================================
# LIST SAVED RESULTS ENDPOINT
# =============================================


@app.get("/saved-results")
def get_saved_results():

    try:
        files = list_saved_results()
        history = []

        for filename in files:
            file_path = RESULTS_DIR / filename
            result = load_results(file_path)

            if result.get("success"):
                history.append({
                    "filename": filename,
                    "data": result.get("data")
                })

        return {
            "status": "success",
            "total_files": len(history),
            "saved_results": history
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not retrieve saved results: {str(error)}"
        )
@app.post("/generate-questions")
def generate_questions(data: QuestionConfig):
    check_credentials()

    if not data.image_base64.strip():
        raise HTTPException(status_code=400, detail="Image data is required")

    image_data = data.image_base64.strip()
    if not image_data.startswith("data:image/"):
        image_data = "data:image/png;base64," + image_data

    prompt = f"""
Analyze this image for domain: {data.domain}, category: {data.category}.
Generate exactly {data.question_count} {data.question_type} visual questions.
Return ONLY valid JSON:
{{"questions":[{{"question":"...","expected_answer":"...","question_type":"..."}}]}}
Do not include markdown or explanations.
"""

    try:
        response = requests.post(
            QWEN_API_URL,
            headers=get_headers(),
            json={
                "messages": [{
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {"type": "image_url", "image_url": {"url": image_data}}
                    ]
                }],
                "max_tokens": 2048,
                "temperature": 0.2
            },
            timeout=120
        )

        if not response.ok:
            raise HTTPException(status_code=response.status_code, detail=response.text)

        result = response.json()
        output = result.get("result", {})
        answer = (
            output.get("response", "") if isinstance(output, dict)
            else output if isinstance(output, str)
            else result.get("response", "")
        )

        cleaned = re.sub(r"```(?:json)?|```", "", answer, flags=re.IGNORECASE).strip()
        match = re.search(r"\{[\s\S]*\}", cleaned)
        if not match:
            raise ValueError("AI did not return valid JSON")

        questions = json.loads(match.group()).get("questions", [])
        if not isinstance(questions, list) or len(questions) != data.question_count:
            raise ValueError("AI returned an incorrect number of questions")

        for question in questions:
            if not isinstance(question, dict) or not question.get("question") or not question.get("expected_answer"):
                raise ValueError("Invalid question or expected answer")
            question["question_type"] = data.question_type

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
        raise HTTPException(status_code=504, detail="Question generation timed out")
    except requests.exceptions.RequestException as error:
        raise HTTPException(status_code=502, detail=f"Qwen API error: {str(error)}")
    except (ValueError, TypeError) as error:
        raise HTTPException(status_code=502, detail=f"Could not process AI response: {str(error)}")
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

