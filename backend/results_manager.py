
import json
from pathlib import Path
from datetime import datetime

ROOT_DIR = Path(__file__).resolve().parent.parent
RESULTS_DIR = ROOT_DIR / "results"


def save_results(data):
    try:
        RESULTS_DIR.mkdir(parents=True, exist_ok=True)

        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        file_path = RESULTS_DIR / f"evaluation_{timestamp}.json"

        with open(file_path, "w", encoding="utf-8") as file:
            json.dump(data, file, indent=4, ensure_ascii=False)

        return {
            "success": True,
            "message": "Results saved successfully.",
            "file": str(file_path)
        }

    except (OSError, TypeError, ValueError) as error:
        return {
            "success": False,
            "error": str(error)
        }


def load_results(file_path):
    try:
        path = Path(file_path)

        with open(path, "r", encoding="utf-8") as file:
            data = json.load(file)

        return {
            "success": True,
            "data": data
        }

    except (OSError, json.JSONDecodeError) as error:
        return {
            "success": False,
            "error": str(error)
        }


def list_saved_results():
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    return [
        file.name
        for file in sorted(RESULTS_DIR.glob("*.json"))
    ]
