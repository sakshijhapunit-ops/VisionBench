# VisionBench

## AI-Powered Visual Task Generation and Model Evaluation

VisionBench is an AI-powered platform designed to generate synthetic images, create visual questions with expected answers, and evaluate vision model responses.

The project demonstrates an end-to-end visual task generation and evaluation pipeline.

## Features

- **Image Generation:** Generates synthetic images using AI.
- **Question Generation:** Creates five types of visual questions:
  - Object Detection
  - Object Recognition
  - Visual Understanding
  - Counting
  - Scene Understanding
- **Model Evaluation:** Evaluates model-generated answers against expected answers.
- **Results Dashboard:** Displays saved evaluation results.

## Supported Domains

- Agriculture
- Industrial
- Road & Traffic
- Retail
- Documents

## Technology Stack

**Frontend**
- HTML
- CSS
- JavaScript

**Backend**
- Python
- FastAPI

**AI Models**
- Cloudflare FLUX.1 Schnell for image generation
- Llama 3.2 11B Vision Instruct for visual question answering

**Evaluation**
- Exact Match
- Text Similarity using SequenceMatcher

## Project Structure

```text
VisionBench/
├── backend/
├── frontend/
├── dataset/
├── results/
├── requirements.txt
├── README.md
└── .gitignore
```

## Setup Instructions

### 1. Clone the repository

```bash
git clone https://github.com/sakshijhapunit-ops/VisionBench.git
cd VisionBench
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure environment variables

Create a `.env` file in the project root and configure:

```text
CLOUDFLARE_ACCOUNT_ID=your_account_id
CLOUDFLARE_API_TOKEN=your_api_token
```

Use your own Cloudflare credentials. Never upload the `.env` file or expose API tokens.

### 4. Start the backend

```bash
uvicorn backend.main:app --reload
```

Backend runs at:

`http://127.0.0.1:8000`

### 5. Open the frontend

Open `frontend/index.html` in a browser or use a local development server.

## Workflow

1. Select a visual domain and category.
2. Generate synthetic images.
3. Generate visual questions and expected answers.
4. Evaluate vision model responses.
5. View saved evaluation results in the dashboard.

## Evaluation Methodology

VisionBench uses automated text-based evaluation:

- **Exact Match:** Checks whether normalized predicted and expected answers match exactly.
- **Similarity Score:** Uses Python's SequenceMatcher to calculate character-level text similarity.

Evaluation results are stored as JSON files.

## Current Implementation and Limitations

- The current evaluation implementation uses one vision model: Llama 3.2 11B Vision Instruct.
- Expected answers are AI-generated and have not been independently human-verified.
- Text similarity is not a substitute for semantic or human evaluation of visual understanding.
- Automated evaluation results should be interpreted as preliminary findings.

## Demo

Live application: https://visionbench.netlify.app/

## Conclusion

VisionBench demonstrates an end-to-end workflow for synthetic visual data generation, question generation, and automated vision model evaluation.