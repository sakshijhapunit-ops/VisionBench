
from backend.metrics import calculate_metrics


def compare_models(model_results):
    comparison = []

    for model_name, results in model_results.items():
        metrics = calculate_metrics(results)

        comparison.append({
            "model_name": model_name,
            **metrics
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

