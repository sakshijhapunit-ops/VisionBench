
import re
from difflib import SequenceMatcher

from backend.model_runner import run_vision_model


# =============================================
# VISIONBENCH - MODEL EVALUATION
# =============================================

def normalize_text(text):
    if not isinstance(text, str):
        text = str(text)

    text = text.lower().strip()
    text = re.sub(r"[^\w\s]", "", text)
    text = re.sub(r"\s+", " ", text)

    return text


def calculate_exact_match(expected, predicted):
    expected = normalize_text(expected)
    predicted = normalize_text(predicted)

    return 1.0 if expected == predicted else 0.0


def calculate_similarity(expected, predicted):
    expected = normalize_text(expected)
    predicted = normalize_text(predicted)

    if not expected or not predicted:
        return 0.0

    score = SequenceMatcher(
        None, expected, predicted
    ).ratio()

    return round(score * 100, 2)


def evaluate_answer(expected_answer, predicted_answer):

    if not expected_answer:
        return {
            "exact_match": 0,
            "similarity_score": 0,
            "status": "Invalid expected answer"
        }

    if not predicted_answer:
        predicted_answer = ""

    exact_match = calculate_exact_match(
        expected_answer,
        predicted_answer
    )

    similarity = calculate_similarity(
        expected_answer,
        predicted_answer
    )

    return {
        "expected_answer": expected_answer,
        "predicted_answer": predicted_answer,
        "exact_match": exact_match,
        "similarity_score": similarity,
        "status": (
            "Exact Match"
            if exact_match
            else "Needs Review"
        )
    }


def evaluate_model_results(results):

    evaluated_results = []

    for item in results:

        evaluation = evaluate_answer(
            item.get("expected_answer", ""),
            item.get("predicted_answer", "")
        )

        evaluated_results.append({
            "question": item.get("question", ""),
            **evaluation
        })

    total = len(evaluated_results)

    if total == 0:
        return {
            "total_questions": 0,
            "exact_matches": 0,
            "average_similarity": 0,
            "accuracy": 0,
            "results": []
        }

    exact_matches = sum(
        item["exact_match"]
        for item in evaluated_results
    )

    average_similarity = sum(
        item["similarity_score"]
        for item in evaluated_results
    ) / total

    accuracy = (exact_matches / total) * 100

    return {
        "total_questions": total,
        "exact_matches": exact_matches,
        "average_similarity": round(
            average_similarity, 2
        ),
        "accuracy": round(accuracy, 2),
        "results": evaluated_results
    }


def evaluate_image_question(
    image_base64,
    question,
    expected_answer
):
    """
    Run vision model and evaluate its answer.
    """

    model_response = run_vision_model(
        image_base64,
        question
    )

    if not model_response.get("success"):
        return {
            "success": False,
            "error": model_response.get("error")
        }

    predicted_answer = model_response.get(
        "predicted_answer", ""
    )

    evaluation = evaluate_answer(
        expected_answer,
        predicted_answer
    )

    return {
        "success": True,
        "model_name": model_response.get("model_name"),
        "question": question,
        **evaluation
    }


def compare_models(model_results):

    comparison = []

    for model_name, results in model_results.items():

        comparison.append({
            "model_name": model_name,
            "accuracy": results.get("accuracy", 0),
            "average_similarity": results.get(
                "average_similarity", 0
            ),
            "total_questions": results.get(
                "total_questions", 0
            )
        })

    comparison.sort(
        key=lambda item: item["accuracy"],
        reverse=True
    )

    return {
        "model_comparison": comparison,
        "best_model": (
            comparison[0]["model_name"]
            if comparison else None
        )
    }
