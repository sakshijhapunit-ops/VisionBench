
// =============================================
// VISIONBENCH - SCRIPT.JS
// AI IMAGE + QUESTION GENERATION + EVALUATION
// =============================================

let imageTotal = 0;
let questionTotal = 0;
let modelsSelectedTotal = 0;

let generatedImages = [];
let generatedQuestions = [];

let currentDomain = "Agriculture";
let currentCategory = "Crop Disease Detection";
let evaluationResults = {};

const API_URL = "https://visionbench-s8l7.onrender.com";

const pageNames = {
    home: "Home",
    images: "Generate Images",
    questions: "Generated Questions",
    evaluation: "Evaluate Models",
    dashboard: "Results Dashboard"
};

// =============================================
// DOMAIN AND CATEGORY DATA
// =============================================

const domainCategories = {
    "Agriculture": [
        "Crop Disease Detection",
        "Plant Identification",
        "Fruit & Vegetable Detection",
        "Weed Detection",
        "Crop Health Monitoring"
    ],

    "Industrial": [
        "Product Defect Detection",
        "Machine Inspection",
        "Surface Defect Detection",
        "Safety Equipment Detection",
        "Quality Inspection"
    ],

    "Road & Traffic": [
        "Vehicle Detection",
        "Traffic Sign Recognition",
        "Traffic Signal Detection",
        "Pedestrian Detection",
        "Lane Detection"
    ],

    "Retail": [
        "Product Detection",
        "Shelf Monitoring",
        "Barcode Recognition",
        "Price Tag Recognition",
        "Stock Detection"
    ],

    "Documents": [
        "Invoice Recognition",
        "Receipt Recognition",
        "Form Understanding",
        "Text Recognition (OCR)",
        "Table Extraction"
    ]
};

// =============================================
// HOME PAGE
// =============================================

function homePage() {
    return `
        <section class="hero">
            <p class="menu-label">WELCOME TO VISIONBENCH</p>

            <h1>
                Test the Vision.<br>
                Measure the Intelligence.
            </h1>

            <p>
                An AI-powered platform to generate synthetic images,
                create visual questions and evaluate AI vision models.
            </p>

            <button class="primary-button"
                onclick="openPage('images')">
                Get Started ΓåÆ
            </button>
        </section>

        <h2>Explore VisionBench</h2>

        <section class="feature-grid">
            <div class="feature-card">
                <h3>Γûº Generate Images</h3>
                <p>Create AI-generated synthetic images.</p>
                <button onclick="openPage('images')">Explore ΓåÆ</button>
            </div>

            <div class="feature-card">
                <h3>Γ£Ä Generate Questions</h3>
                <p>Create visual questions with expected answers.</p>
                <button onclick="openPage('images')">Explore ΓåÆ</button>
            </div>

            <div class="feature-card">
                <h3>Γùê Evaluate Models</h3>
                <p>Evaluate AI vision model responses.</p>
                <button onclick="openPage('evaluation')">Explore ΓåÆ</button>
            </div>

            <div class="feature-card">
                <h3>ΓûÑ Results Dashboard</h3>
                <p>View your project progress.</p>
                <button onclick="openPage('dashboard')">Explore ΓåÆ</button>
            </div>
        </section>

        <section class="panel">
            <h2>About VisionBench</h2>
            <p>
                VisionBench tests AI vision models across
                Agriculture, Industrial, Road & Traffic, Retail
                and Documents under different visual conditions.
            </p>
        </section>
    `;
}

// =============================================
// GENERATE IMAGES PAGE
// =============================================

function imagesPage() {
    return `
        <section class="page-heading">
            <h1>Generate Images</h1>
            <p>Create synthetic images for visual AI benchmarking.</p>
        </section>

        <section class="panel">
            <label for="imageDomain">Select Domain</label>
            <select id="imageDomain">
                ${Object.keys(domainCategories).map(domain => `
                    <option value="${domain}" ${domain === currentDomain ? "selected" : ""}>
                        ${domain}
                    </option>
                `).join("")}
            </select>

            <label for="imageCategory">Select Category</label>
            <select id="imageCategory">
                ${(domainCategories[currentDomain] || []).map(category => `
                    <option value="${category}" ${category === currentCategory ? "selected" : ""}>
                        ${category}
                    </option>
                `).join("")}
            </select>

            <label for="imageCount">Number of Images (1-3)</label>
            <input id="imageCount" type="number" min="1" max="3" value="1">

            <label for="imageCondition">Image Condition / Prompt</label>
            <textarea id="imageCondition" rows="3"
                placeholder="Describe the visual condition, e.g. healthy crop, damaged leaf, low lighting..."></textarea>

            <button class="primary-button" id="generateImageButton"
                onclick="generateImages()">
                Generate Images
            </button>

            <div id="imageResults"></div>
        </section>
    `;
}

// =============================================
// UPDATE CATEGORY OPTIONS
// =============================================

function updateCategoryOptions() {
    const domainSelect = document.getElementById("imageDomain");
    const categorySelect = document.getElementById("imageCategory");

    if (!domainSelect || !categorySelect) return;

    currentDomain = domainSelect.value;
    const categories = domainCategories[currentDomain] || [];

    categorySelect.innerHTML = categories.map(category => `
        <option value="${category}">${category}</option>
    `).join("");

    if (categories.includes(currentCategory)) {
        categorySelect.value = currentCategory;
    } else {
        currentCategory = categories[0] || "";
        categorySelect.value = currentCategory;
    }
}

// =============================================
// GENERATE AI IMAGES
// =============================================

async function generateImages() {
    const domain = document.getElementById("imageDomain").value;
    const category = document.getElementById("imageCategory").value;
    const count = Number(document.getElementById("imageCount").value);
    const condition = document.getElementById("imageCondition").value;

    const result = document.getElementById("imageResults");
    const button = document.getElementById("generateImageButton");

    if (!Number.isInteger(count) || count < 1 || count > 3) {
        result.textContent = "Please select between 1 and 3 images.";
        return;
    }

    button.disabled = true;
    button.textContent = "Generating Images...";

    result.innerHTML = `
        <div class="result-box">
            <h3>Generating AI Images...</h3>
            <p>Please wait.</p>
        </div>
    `;

    try {
        const response = await fetch(`${API_URL}/generate-images`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                domain,
                category,
                image_count: count,
                condition
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                typeof data.detail === "string"
                    ? data.detail
                    : JSON.stringify(data.detail || data)
            );
        }

        if (!data.generated_images || data.generated_images.length === 0) {
            throw new Error("Backend did not return generated images.");
        }

        generatedImages = data.generated_images.map((image, index) => ({
            ...image,
            id: index,
            domain,
            category,
            condition,
            questions: [],
            analyzing: false
        }));

        generatedQuestions = [];
        questionTotal = 0;
        imageTotal = generatedImages.length;
        evaluationResults = {};

        currentDomain = domain;
        currentCategory = category;

        displayGeneratedImages();

    } catch (error) {
        result.innerHTML = `
            <div class="result-box">
                <h3>Image Generation Error</h3>
                <p>${escapeHTML(error.message)}</p>
                <p>Check whether your backend is running.</p>
            </div>
        `;

        console.error(error);

    } finally {
        button.disabled = false;
        button.textContent = "Generate Images";
    }
}

// =============================================
// DISPLAY GENERATED IMAGES
// =============================================

function displayGeneratedImages() {
    const result = document.getElementById("imageResults");
    if (!result) return;

    const imageHTML = generatedImages.map((image, index) => {
        const imageSource = getImageSource(image);

        return `
            <div class="result-box">
                <h3>Generated Image ${index + 1}</h3>

                <img
                    src="${escapeHTML(imageSource)}"
                    alt="AI generated image"
                    style="
                        width:100%;
                        max-width:500px;
                        height:auto;
                        border-radius:12px;
                        display:block;
                        margin-top:15px;
                    "
                >

                <p><b>Domain:</b> ${escapeHTML(image.domain)}</p>
                <p><b>Category:</b> ${escapeHTML(image.category)}</p>
                <p><b>Condition:</b> ${escapeHTML(image.condition)}</p>

                <button
                    class="primary-button"
                    id="questionButton${index}"
                    onclick="generateQuestions(${index})"
                    ${image.questions.length ? "disabled" : ""}
                >
                    ${image.questions.length ? "Questions Generated Γ£ô" : "Generate Questions"}
                </button>

                <div id="questionsForImage${index}">
                    ${image.questions.length
                        ? renderQuestionList(image.questions)
                        : ""}
                </div>
            </div>
        `;
    }).join("");

    result.innerHTML = `
        <div class="result-box">
            <h2>AI Images Generated Successfully!</h2>
            <p><b>Images:</b> ${imageTotal}</p>
            <p><b>Domain:</b> ${escapeHTML(currentDomain)}</p>
            <p><b>Category:</b> ${escapeHTML(currentCategory)}</p>
        </div>

        <h2>Generated Images</h2>
        ${imageHTML}
    `;
}

// =============================================
// IMAGE SOURCE HELPER
// =============================================

function getImageSource(image) {
    if (image.data_uri) return image.data_uri;

    if (image.image_base64) {
        return "data:image/jpeg;base64," + image.image_base64;
    }

    return "";
}

// =============================================
// EXTRACT QUESTIONS FROM BACKEND RESPONSE
// =============================================

function extractQuestions(data) {
    let content =
        data?.questions ||
        data?.result?.questions ||
        data?.response ||
        data?.result?.response ||
        data?.result?.text ||
        data?.text ||
        data?.result;

    if (typeof content === "string") {
        content = content
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim();

        try {
            content = JSON.parse(content);
        } catch (error) {
            console.log("AI returned non-JSON text:", content);
            return [];
        }
    }

    if (Array.isArray(content)) {
        return content;
    }

    if (content && Array.isArray(content.questions)) {
        return content.questions;
    }

    if (content && content.result &&
        Array.isArray(content.result.questions)) {
        return content.result.questions;
    }

    return [];
}

// =============================================
// GENERATE QUESTIONS FOR EACH IMAGE
// =============================================

async function generateQuestions(imageIndex) {
    const image = generatedImages[imageIndex];

    if (!image) {
        alert("Image not found. Generate an image first.");
        return;
    }

    const button = document.getElementById(`questionButton${imageIndex}`);
    const result = document.getElementById(`questionsForImage${imageIndex}`);

    if (!image.image_base64) {
        result.innerHTML = "<p>Image data is missing. Please generate the image again.</p>";
        return;
    }

    button.disabled = true;
    button.textContent = "Analysing Image...";

    result.innerHTML = `
        <div class="result-box">
            <h3>AI is analysing your image...</h3>
            <p>Generating questions and expected answers. Please wait.</p>
        </div>
    `;

    try {
        const response = await fetch(`${API_URL}/generate-questions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                image_base64: image.image_base64,
                domain: image.domain || currentDomain || "Agriculture",
                category: image.category || currentCategory || "General",
                question_type: "Visual Understanding",
                question_count: 5
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Question generation failed.");
        }

        const questions = extractQuestions(data);

        if (questions.length !== 5) {
            throw new Error(
                `Expected 5 questions, but received ${questions.length}.`
            );
        }

        image.questions = questions.map((item, index) => ({
            id: `${imageIndex}-${index}`,
            type: item.question_type || item.type || "Visual Understanding",
            question: item.question || item.q || "",
            expected_answer:
                item.expected_answer || item.answer || item.a || "",
            image_base64: image.image_base64
        }));

        generatedQuestions = generatedImages.flatMap(
            item => item.questions || []
        );

        questionTotal = generatedQuestions.length;

        result.innerHTML = renderQuestionList(image.questions);
        button.textContent = "Questions Generated Γ£ô";

    } catch (error) {
        console.error("Question Generation Error:", error);

        result.innerHTML = `
            <div class="result-box">
                <h3>Question Generation Error</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;

        button.disabled = false;
        button.textContent = "Try Again";
    }
}

// =============================================
// RENDER QUESTION LIST
// =============================================

function renderQuestionList(questions) {
    if (!questions || !questions.length) return "";

    return `
        <div class="result-box">
            <h3>AI Generated Questions</h3>

            ${questions.map((item, index) => `
                <div class="question-card"
                    style="
                        padding:15px;
                        margin:12px 0;
                        border:1px solid #8885;
                        border-radius:10px;
                    ">

                    <p><b>Question ${index + 1}</b></p>
                    <p>${escapeHTML(item.question)}</p>
                    <p><b>Type:</b> ${escapeHTML(item.type)}</p>

                    <button class="primary-button"
                        onclick="openQuestionDetail('${item.id}')">
                        View Answer ΓåÆ
                    </button>
                </div>
            `).join("")}
        </div>
    `;
}

// =============================================
// QUESTION DETAIL VIEW
// =============================================

function openQuestionDetail(questionId) {
    const question = generatedQuestions.find(
        item => item.id === questionId
    );

    if (!question) return;

    const content = document.getElementById("pageContent");

    content.innerHTML = `
        <section class="page-heading">
            <h1>Question Details</h1>
            <p>AI-generated question and expected answer.</p>
        </section>

        <section class="panel">
            <h2>${escapeHTML(question.question)}</h2>

            <p>
                <b>Question Type:</b>
                ${escapeHTML(question.type)}
            </p>

            <div class="result-box">
                <h3>Expected Answer</h3>
                <p>${escapeHTML(question.expected_answer)}</p>
            </div>

            <button class="primary-button"
                onclick="openPage('questions')">
                ΓåÉ Back to Questions
            </button>
        </section>
    `;

    document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.remove("active");
    });

    window.scrollTo(0, 0);
}

// =============================================
// QUESTIONS PAGE
// =============================================

function questionsPage() {
    const allQuestions = generatedImages.flatMap(
        image => image.questions || []
    );

    return `
        <section class="page-heading">
            <h1>Generated Questions</h1>
            <p>Questions generated by analysing your images.</p>
        </section>

        <section class="panel">
            <h2>Question Summary</h2>
            <p><b>Total Questions:</b> ${allQuestions.length}</p>

            ${allQuestions.length
                ? renderQuestionList(allQuestions)
                : `<p>No questions generated yet. Generate an image first.</p>`
            }
        </section>
    `;
}

// =============================================
// EVALUATION PAGE
// =============================================

function evaluationPage() {
    return `
        <section class="page-heading">
            <h1>Evaluate AI Models</h1>
            <p>Select AI models for benchmarking.</p>
        </section>

        <section class="panel">
            <label>Select AI Models</label>

            <select id="modelChoice" multiple size="5">
                <option value="GPT Vision">GPT Vision</option>
                <option value="Gemini Vision">Gemini Vision</option>
                <option value="Claude Vision">Claude Vision</option>
                <option value="Llama Vision">Llama Vision</option>
                <option value="Other Vision Model">Other Vision Model</option>
            </select>

            <p>Select multiple models using Ctrl + Click.</p>
            <p><b>Currently integrated:</b> Llama Vision</p>

            <button class="primary-button" id="startEvaluationButton"
                onclick="evaluateModels()">
                Start Evaluation
            </button>

            <div id="evaluationResults"></div>
        </section>
    `;
}

// =============================================
// EVALUATE MODELS - LLAMA VISION
// =============================================

async function evaluateModels() {
    const select = document.getElementById("modelChoice");
    const result = document.getElementById("evaluationResults");
    const button = document.getElementById("startEvaluationButton");

    if (!select || !result || !button) return;

    const selectedModels = Array.from(select.selectedOptions)
        .map(option => option.value);

    if (generatedImages.length === 0 || generatedQuestions.length === 0) {
        result.innerHTML = `
            <div class="result-box">
                <p>First generate images and questions.</p>
            </div>
        `;
        return;
    }

    if (selectedModels.length === 0) {
        result.innerHTML = `
            <div class="result-box">
                <p>Please select Llama Vision to start evaluation.</p>
            </div>
        `;
        return;
    }

    if (!selectedModels.includes("Llama Vision")) {
        result.innerHTML = `
            <div class="result-box">
                <p>Llama Vision is currently connected to the backend.</p>
                <p>Please select Llama Vision to run the evaluation.</p>
                <p>GPT, Gemini and Claude integration is not connected yet.</p>
            </div>
        `;
        return;
    }

    modelsSelectedTotal = selectedModels.length;

    button.disabled = true;
    button.textContent = "Evaluating...";

    result.innerHTML = `
        <div class="result-box">
            <h3>Evaluation in Progress...</h3>
            <p>Sending images and questions to Llama Vision.</p>
            <p>Please wait. This may take some time.</p>
        </div>
    `;

    try {
        const allResults = [];

        for (let i = 0; i < generatedImages.length; i++) {
            const image = generatedImages[i];

            for (let j = 0; j < image.questions.length; j++) {
                const question = image.questions[j];

                result.innerHTML = `
                    <div class="result-box">
                        <h3>Evaluation in Progress...</h3>
                        <p>Evaluating image ${i + 1} of ${generatedImages.length}</p>
                        <p>Question ${j + 1} of ${image.questions.length}</p>
                        <p>Please wait...</p>
                    </div>
                `;

                const response = await fetch(`${API_URL}/evaluate-image`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        image_base64: image.image_base64,
                        question: question.question,
                        expected_answer: question.expected_answer
                    })
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        typeof data.detail === "string"
                            ? data.detail
                            : JSON.stringify(data.detail || data)
                    );
                }

                const evaluation = data.evaluation || data;

                if (evaluation.success === false) {
                    throw new Error(
                        evaluation.error || "Model evaluation failed."
                    );
                }

                allResults.push({
                    question: question.question,
                    expected_answer: evaluation.expected_answer || question.expected_answer,
                    predicted_answer: evaluation.predicted_answer || "",
                    exact_match: Number(evaluation.exact_match || 0),
                    similarity_score: Number(evaluation.similarity_score || 0),
                    status: evaluation.status || "Needs Review"
                });
            }
        }

        if (allResults.length === 0) {
            throw new Error("No evaluation results were returned.");
        }

        const totalQuestions = allResults.length;

        const exactMatches = allResults.filter(
            item => item.exact_match === 1
        ).length;

        const averageSimilarity = allResults.reduce(
            (total, item) => total + item.similarity_score,
            0
        ) / totalQuestions;

        const exactMatchRate = (exactMatches / totalQuestions) * 100;

        const modelSummary = {
            accuracy: Number(exactMatchRate.toFixed(2)),
            average_similarity: Number(averageSimilarity.toFixed(2)),
            total_questions: totalQuestions,
            exact_matches: exactMatches,
            results: allResults
        };

        evaluationResults = {
            "Llama Vision": modelSummary
        };

        
        // Send evaluation results to backend comparison endpoint
        const compareResponse = await fetch(`${API_URL}/compare-models`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model_results: {
                    "Llama Vision": allResults
                }
            })
        });



        const compareData = await compareResponse.json();

        if (!compareResponse.ok) {
            throw new Error(
                typeof compareData.detail === "string"
                    ? compareData.detail
                    : JSON.stringify(compareData.detail || compareData)
            );
        }

        const bestModel =
            compareData.best_model ||
            compareData.comparison?.best_model ||
            "Llama Vision";

        displayEvaluationResults(
            modelSummary,
            bestModel,
            compareData
        );

    } catch (error) {
        console.error("Evaluation Error:", error);

        result.innerHTML = `
            <div class="result-box">
                <h3>Evaluation Error</h3>
                <p>${escapeHTML(error.message)}</p>
                <p>Check that the backend is running and try again.</p>
            </div>
        `;

    } finally {
        button.disabled = false;
        button.textContent = "Start Evaluation";
    }
}

// =============================================
// DISPLAY EVALUATION RESULTS
// =============================================

function displayEvaluationResults(summary, bestModel, compareData) {
    const result = document.getElementById("evaluationResults");

    if (!result) return;

    const questionHTML = summary.results.map((item, index) => `
        <div class="result-box">
            <h3>Question ${index + 1}</h3>

            <p><b>Question:</b> ${escapeHTML(item.question)}</p>

            <p>
                <b>Expected Answer:</b>
                ${escapeHTML(item.expected_answer)}
            </p>

            <p>
                <b>Predicted Answer:</b>
                ${escapeHTML(item.predicted_answer)}
            </p>

            <p>
                <b>Text Similarity:</b>
                ${item.similarity_score.toFixed(2)}%
            </p>

            <p>
                <b>Exact Match:</b>
                ${item.exact_match === 1 ? "Yes" : "No"}
            </p>

            <p><b>Status:</b> ${escapeHTML(item.status)}</p>
        </div>
    `).join("");

    result.innerHTML = `
        <div class="result-box">
            <h2>Evaluation Completed Successfully!</h2>

            <p><b>Evaluated Model:</b> Llama Vision</p>
            <p><b>Total Questions:</b> ${summary.total_questions}</p>
            <p><b>Exact Matches:</b> ${summary.exact_matches}</p>
            <p><b>Exact Match Rate:</b> ${summary.accuracy.toFixed(2)}%</p>
            <p><b>Average Text Similarity:</b> ${summary.average_similarity.toFixed(2)}%</p>
            <p><b>Best Model:</b> ${escapeHTML(bestModel)}</p>
        </div>

        <h2>Detailed Evaluation Results</h2>

        ${questionHTML}

        <p>
            Note: Exact Match Rate checks whether the predicted answer
            matches the expected answer after text normalization.
            Text Similarity is a string similarity score, not semantic accuracy.
        </p>
    `;
}

// =============================================
// DASHBOARD
// =============================================

function dashboardPage() {
    const llamaResults = evaluationResults["Llama Vision"];

    return `
        <section class="page-heading">
            <h1>Results Dashboard</h1>
            <p>Overview of your VisionBench project.</p>
        </section>

        <section class="stats-grid">
            <div class="feature-card">
                <h2>${imageTotal}</h2>
                <p>AI Generated Images</p>
            </div>

            <div class="feature-card">
                <h2>${questionTotal}</h2>
                <p>AI Generated Questions</p>
            </div>

            <div class="feature-card">
                <h2>${modelsSelectedTotal}</h2>
                <p>Selected Models</p>
            </div>
        </section>

        <section class="panel">
            <h2>Project Progress</h2>

            <p>AI Image Generation: ${imageTotal > 0 ? "Completed" : "Not Started"}</p>
            <p>AI Question Generation: ${questionTotal > 0 ? "Completed" : "Not Started"}</p>
            <p>Model Selection: ${modelsSelectedTotal > 0 ? "Started" : "Not Started"}</p>
            <p>Actual Model Evaluation: ${llamaResults ? "Completed" : "Not Started"}</p>

            ${llamaResults ? `
                <div class="result-box">
                    <h3>Llama Vision Results</h3>
                    <p><b>Exact Match Rate:</b> ${llamaResults.accuracy.toFixed(2)}%</p>
                    <p><b>Average Text Similarity:</b> ${llamaResults.average_similarity.toFixed(2)}%</p>
                    <p><b>Total Questions Evaluated:</b> ${llamaResults.total_questions}</p>
                </div>
            ` : `
                <p>Complete model evaluation to view your results here.</p>
            `}
        </section>
    `;
}

// =============================================
// SAFE TEXT DISPLAY
// =============================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// =============================================
// PAGE NAVIGATION
// =============================================

function openPage(page) {
    const content = document.getElementById("pageContent");

    const pages = {
        home: homePage,
        images: imagesPage,
        questions: questionsPage,
        evaluation: evaluationPage,
        dashboard: dashboardPage
    };

    if (!pages[page]) return;

    content.innerHTML = pages[page]();

    document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    if (page === "images") {
        updateCategoryOptions();

        document.getElementById("imageDomain")
            .addEventListener("change", updateCategoryOptions);

        document.getElementById("imageCategory")
            .addEventListener("change", function () {
                currentCategory = this.value;
            });
    }

    addRecent(page);

    if (window.innerWidth <= 768) {
        document.getElementById("sidebar")
            ?.classList.remove("open");
    }

    window.scrollTo(0, 0);
}

// =============================================
// RECENT ACTIVITY
// =============================================

function addRecent(page) {
    let recentPages = JSON.parse(
        localStorage.getItem("visionRecentPages") || "[]"
    );

    recentPages = recentPages.filter(item => item !== page);
    recentPages.unshift(page);
    recentPages = recentPages.slice(0, 5);

    localStorage.setItem(
        "visionRecentPages",
        JSON.stringify(recentPages)
    );

    renderRecent();
}

function renderRecent() {
    const recentList = document.getElementById("recentList");

    if (!recentList) return;

    const recentPages = JSON.parse(
        localStorage.getItem("visionRecentPages") || "[]"
    );

    recentList.innerHTML = "";

    recentPages.forEach(page => {
        if (!pageNames[page]) return;

        const button = document.createElement("button");
        button.className = "recent-item";
        button.textContent = "ΓÇó " + pageNames[page];

        button.addEventListener("click", () => openPage(page));

        recentList.appendChild(button);
    });
}

// =============================================
// SIDEBAR
// =============================================

const menuButton = document.getElementById("menuButton");
const sidebar = document.getElementById("sidebar");
const mainArea = document.querySelector(".main-area");

if (menuButton && sidebar && mainArea) {
    menuButton.addEventListener("click", () => {
        if (window.innerWidth <= 768) {
            sidebar.classList.toggle("open");
        } else {
            sidebar.classList.toggle("closed");
            mainArea.classList.toggle("expanded");
        }
    });
}

// =============================================
// DARK MODE
// =============================================

const themeButton = document.getElementById("themeButton");

function setTheme(isDark) {
    document.body.classList.toggle("dark", isDark);

    if (themeButton) {
        themeButton.textContent = isDark
            ? "ΓÿÇ∩╕Å Switch to Light Mode"
            : "≡ƒîÖ Switch to Dark Mode";
    }

    localStorage.setItem(
        "visionTheme",
        isDark ? "dark" : "light"
    );
}

if (themeButton) {
    themeButton.addEventListener("click", () => {
        const isDark = !document.body.classList.contains("dark");
        setTheme(isDark);
    });
}

// =============================================
// INITIALIZE WEBSITE
// =============================================

const savedTheme = localStorage.getItem("visionTheme");

setTheme(savedTheme === "dark");
renderRecent();

document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", () => {
        openPage(button.dataset.page);
    });
});

openPage("home");

