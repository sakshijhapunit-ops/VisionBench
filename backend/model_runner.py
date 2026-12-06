

import os
import requests
from pathlib import Path
from dotenv import load_dotenv


# =============================================
# VISIONBENCH - MODEL RUNNER
# =============================================

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")

ACCOUNT_ID = os.getenv("CLOUDFLARE_ACCOUNT_ID")
API_TOKEN = os.getenv("CLOUDFLARE_API_TOKEN")

MODEL = "@cf/meta/llama-3.2-11b-vision-instruct"

API_URL = (
    f"https://api.cloudflare.com/client/v4/accounts/"
    f"{ACCOUNT_ID}/ai/run/{MODEL}"
)


def run_vision_model(image_base64, question):
    """
    Send an image and question to Cloudflare Vision AI.
    Return the model's predicted answer.
    """

    if not ACCOUNT_ID or not API_TOKEN:
        return {
            "success": False,
            "error": "Cloudflare credentials missing"
        }

    if not image_base64 or not question:
        return {
            "success": False,
            "error": "Image and question are required"
        }

    headers = {
        "Authorization": f"Bearer {API_TOKEN}",
        "Content-Type": "application/json"
    }

    payload = {
        "image": image_base64,
        "prompt": question
    }

    try:
        response = requests.post(
            API_URL,
            headers=headers,
            json=payload,
            timeout=120
        )

        response.raise_for_status()
        data = response.json()

        result = data.get("result", data)

        # Extract generated answer
        if isinstance(result, dict):
            predicted_answer = (
                result.get("response")
                or result.get("answer")
                or result.get("description")
                or str(result)
            )
        else:
            predicted_answer = str(result)

        return {
            "success": True,
            "model_name": MODEL,
            "predicted_answer": predicted_answer
        }

    except requests.RequestException as error:
        return {
            "success": False,
            "error": str(error)
        }

    except (ValueError, TypeError) as error:
        return {
            "success": False,
            "error": f"Invalid model response: {str(error)}"
        }


# Keep the old function name available
def analyze_image(image_base64, question):
    return run_vision_model(image_base64, question)
