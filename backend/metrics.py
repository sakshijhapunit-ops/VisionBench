
def calculate_metrics(results):
    total = len(results)

    if total == 0:
        return {
            "total_questions": 0,
            "exact_matches": 0,
            "accuracy": 0,
            "average_similarity": 0
        }

    exact_matches = sum(
        1 for item in results
        if float(item.get("exact_match", 0)) == 1.0
    )

    total_similarity = sum(
        float(item.get("similarity_score", 0))
        for item in results
    )

    return {
        "total_questions": total,
        "exact_matches": exact_matches,
        "accuracy": round((exact_matches / total) * 100, 2),
        "average_similarity": round(total_similarity / total, 2)
    }
