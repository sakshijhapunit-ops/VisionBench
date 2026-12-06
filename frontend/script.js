
// =============================================
// VISIONBENCH - COMPLETE SCRIPT.JS
// =============================================


// =============================================
// PROJECT DATA
// =============================================

let imageTotal = 0;
let questionTotal = 0;
let modelsSelectedTotal = 0;

let generatedImages = [];
let generatedQuestions = [];

let currentDomain = "Agriculture";
let currentCategory = "Crop Disease Detection";

const pageNames = {
    home: "Home",
    images: "Generate Images",
    questions: "Generate Questions",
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
// DEMO QUESTION AND ANSWER BANK
// =============================================

const questionBank = {

    "Agriculture": [
        {
            q: "What crop is visible in the image?",
            a: "Tomato plant (example answer)"
        },
        {
            q: "What disease symptoms are visible?",
            a: "Brown spots on leaves (example answer)"
        },
        {
            q: "Which part of the plant is affected?",
            a: "Leaves (example answer)"
        },
        {
            q: "Is the plant showing signs of disease?",
            a: "Yes (example answer)"
        },
        {
            q: "What is the main object in the image?",
            a: "Tomato plant (example answer)"
        }
    ],

    "Industrial": [
        {
            q: "Is a visible product defect present?",
            a: "Yes (example answer)"
        },
        {
            q: "Which part shows the defect?",
            a: "Product surface (example answer)"
        },
        {
            q: "What type of defect is visible?",
            a: "Surface scratch (example answer)"
        },
        {
            q: "Is the product quality acceptable?",
            a: "No (example answer)"
        },
        {
            q: "What is the main object?",
            a: "Industrial component (example answer)"
        }
    ],

    "Road & Traffic": [
        {
            q: "Which vehicles are visible?",
            a: "Cars and motorcycles (example answer)"
        },
        {
            q: "Is a traffic sign visible?",
            a: "Yes (example answer)"
        },
        {
            q: "How many vehicles are visible?",
            a: "3 (example answer)"
        },
        {
            q: "Is a pedestrian visible?",
            a: "Yes (example answer)"
        },
        {
            q: "What is the scene?",
            a: "Road intersection (example answer)"
        }
    ],

    "Retail": [
        {
            q: "What product is visible?",
            a: "Packaged food product (example answer)"
        },
        {
            q: "Is a price tag visible?",
            a: "Yes (example answer)"
        },
        {
            q: "Is the shelf stocked?",
            a: "Yes (example answer)"
        },
        {
            q: "How many products are visible?",
            a: "5 (example answer)"
        },
        {
            q: "What is the main scene?",
            a: "Retail store shelf (example answer)"
        }
    ],

    "Documents": [
        {
            q: "What type of document is visible?",
            a: "Invoice (example answer)"
        },
        {
            q: "Is printed text visible?",
            a: "Yes (example answer)"
        },
        {
            q: "Is a date present?",
            a: "Yes (example answer)"
        },
        {
            q: "What is the document's main purpose?",
            a: "Recording a transaction (example answer)"
        },
        {
            q: "Is a table visible?",
            a: "Yes (example answer)"
        }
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
                Get Started →
            </button>

        </section>


        <h2>Explore VisionBench</h2>

        <section class="feature-grid">

            <div class="feature-card">
                <h3>▧ Generate Images</h3>
                <p>Create AI-generated synthetic images.</p>
                <button onclick="openPage('images')">
                    Explore →
                </button>
            </div>


            <div class="feature-card">
                <h3>✎ Generate Questions</h3>
                <p>Create visual questions with expected answers.</p>
                <button onclick="openPage('questions')">
                    Explore →
                </button>
            </div>


            <div class="feature-card">
                <h3>◈ Evaluate Models</h3>
                <p>Prepare AI model benchmarking tests.</p>
                <button onclick="openPage('evaluation')">
                    Explore →
                </button>
            </div>


            <div class="feature-card">
                <h3>▥ Results Dashboard</h3>
                <p>View your project progress.</p>
                <button onclick="openPage('dashboard')">
                    Explore →
                </button>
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

            <p>Generate synthetic images using AI.</p>

        </section>


        <section class="panel">

            <label>Image Domain</label>

            <select id="imageDomain">

                ${Object.keys(domainCategories).map(domain =>

                    `<option value="${domain}"
                    ${domain === currentDomain ? "selected" : ""}>
                    ${domain}
                    </option>`

                ).join("")}

            </select>


            <label>Image Category</label>

            <select id="imageCategory"></select>


            <label>Number of Images (Maximum 3)</label>

            <input
                type="number"
                id="imageCount"
                min="1"
                max="3"
                value="1"
            >


            <label>Visual Condition</label>

            <select id="imageCondition">

                <option value="Normal Lighting">
                    Normal Lighting
                </option>

                <option value="Low Lighting">
                    Low Lighting
                </option>

                <option value="Blur">
                    Blur
                </option>

                <option value="Partial Visibility">
                    Partial Visibility / Occlusion
                </option>

                <option value="Different Backgrounds">
                    Different Backgrounds
                </option>

            </select>


            <button class="primary-button"
                id="generateImageButton"
                onclick="generateImages()">

                Generate Images

            </button>


            <div id="imageResults"></div>

        </section>

    `;

}


// =============================================
// UPDATE CATEGORY DROPDOWN
// =============================================

function updateCategoryOptions() {

    const domainSelect =
        document.getElementById("imageDomain");

    const categorySelect =
        document.getElementById("imageCategory");

    if (!domainSelect || !categorySelect) return;

    currentDomain = domainSelect.value;

    const categories = domainCategories[currentDomain];

    categorySelect.innerHTML = "";

    categories.forEach(category => {

        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        categorySelect.appendChild(option);

    });

    if (categories.includes(currentCategory)) {

        categorySelect.value = currentCategory;

    } else {

        currentCategory = categories[0];

        categorySelect.value = currentCategory;

    }

}


// =============================================
// GENERATE ACTUAL AI IMAGES
// =============================================

async function generateImages() {

    const domain =
        document.getElementById("imageDomain").value;

    const category =
        document.getElementById("imageCategory").value;

    const count =
        Number(document.getElementById("imageCount").value);

    const condition =
        document.getElementById("imageCondition").value;

    const result =
        document.getElementById("imageResults");

    const button =
        document.getElementById("generateImageButton");


    // Validate image count

    if (!Number.isInteger(count) || count < 1 || count > 3) {

        result.textContent =
            "Please select between 1 and 3 images.";

        return;

    }


    button.disabled = true;

    button.textContent = "Generating Images...";

    result.innerHTML = `
        <div class="result-box">
            <h3>Generating AI Images...</h3>
            <p>Please wait. This may take a little time.</p>
        </div>
    `;


    try {

        // Connect to actual image generation endpoint

        const response = await fetch(
            "http://127.0.0.1:8000/generate-images",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    domain: domain,

                    category: category,

                    image_count: count,

                    condition: condition

                })

            }
        );


        const data = await response.json();


        if (!response.ok) {

            throw new Error(
                data.detail || "Image generation failed."
            );

        }


        if (
            !data.generated_images ||
            data.generated_images.length === 0
        ) {

            throw new Error(
                "Backend did not return any generated images."
            );

        }


        // Save generated image data

        generatedImages = data.generated_images;

        imageTotal = generatedImages.length;

        currentDomain = domain;

        currentCategory = category;


        // Display generated images

        const imageHTML = generatedImages.map((image, index) => {

            const imageSource =
                image.data_uri ||
                "data:image/jpeg;base64," + image.image_base64;

            return `

                <div class="result-box">

                    <h3>Generated Image ${index + 1}</h3>

                    <img
                        src="${imageSource}"
                        alt="AI generated ${category}"
                        style="
                            width: 100%;
                            max-width: 500px;
                            height: auto;
                            border-radius: 12px;
                            display: block;
                            margin-top: 15px;
                        "
                    >

                    <p>
                        <b>Domain:</b> ${domain}
                    </p>

                    <p>
                        <b>Category:</b> ${category}
                    </p>

                    <p>
                        <b>Condition:</b> ${condition}
                    </p>

                </div>

            `;

        }).join("");


        result.innerHTML = `

            <div class="result-box">

                <h2>AI Images Generated Successfully!</h2>

                <p>
                    <b>Domain:</b> ${domain}
                </p>

                <p>
                    <b>Category:</b> ${category}
                </p>

                <p>
                    <b>Images Generated:</b> ${imageTotal}
                </p>

                <p>
                    <b>Visual Condition:</b> ${condition}
                </p>

            </div>

            <h2>Generated Images</h2>

            ${imageHTML}

        `;


    }

    catch (error) {

        result.innerHTML = `

            <div class="result-box">

                <h3>Image Generation Error</h3>

                <p>${error.message}</p>

                <p>
                    Check whether your backend is running
                    and Cloudflare API is configured correctly.
                </p>

            </div>

        `;

        console.error(
            "VisionBench image generation error:",
            error
        );

    }

    finally {

        button.disabled = false;

        button.textContent = "Generate Images";

    }

}


// =============================================
// GENERATE QUESTIONS PAGE
// =============================================

function questionsPage() {

    return `

        <section class="page-heading">

            <h1>Generate Questions</h1>

            <p>
                Generate visual questions with expected answers.
            </p>

        </section>


        <section class="panel">

            <label>Selected Domain</label>

            <select id="questionDomain">

                ${Object.keys(domainCategories).map(domain =>

                    `<option value="${domain}"
                    ${domain === currentDomain ? "selected" : ""}>
                    ${domain}
                    </option>`

                ).join("")}

            </select>


            <label>Question Type</label>

            <select id="questionType">

                <option value="Object Detection">
                    Object Detection
                </option>

                <option value="Object Recognition">
                    Object Recognition
                </option>

                <option value="Visual Understanding">
                    Visual Understanding
                </option>

                <option value="Counting">
                    Object Counting
                </option>

                <option value="Scene Understanding">
                    Scene Understanding
                </option>

            </select>


            <label>Number of Questions</label>

            <input
                type="number"
                id="questionCount"
                min="1"
                max="20"
                value="5"
            >


            <button class="primary-button"
                onclick="generateQuestions()">

                Generate Questions

            </button>


            <div id="questionResults"></div>

        </section>

    `;

}


// =============================================
// GENERATE QUESTIONS WITH ANSWERS
// =============================================




async function generateQuestions() {

    const domain =
        document.getElementById("questionDomain").value;

    const type =
        document.getElementById("questionType").value;

    const count =
        Number(document.getElementById("questionCount").value);

    const result =
        document.getElementById("questionResults");

    if (imageTotal === 0 || !generatedImages || generatedImages.length === 0) {
        result.textContent = "Please generate images first.";
        return;
    }

    if (!Number.isInteger(count) || count < 1 || count > 20) {
        result.textContent = "Please select between 1 and 20 questions.";
        return;
    }

    const firstImage = generatedImages[0];

    const imageBase64 =
        firstImage.image_base64 ||
        (firstImage.data_uri ? firstImage.data_uri.split(",").pop() : null);

    if (!imageBase64) {
        result.textContent = "Image data is missing. Please generate images again.";
        return;
    }

    currentDomain = domain;
    questionTotal = count;

    result.innerHTML = `
        <div class="result-box">
            <h3>Generating AI Questions...</h3>
            <p>Please wait while Llama analyses your image.</p>
        </div>
    `;

    try {
        const response = await fetch(
            "http://127.0.0.1:8000/generate-questions",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    image_base64: imageBase64,
                    domain: domain,
                    category: currentCategory,
                    question_type: type,
                    question_count: count
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Question generation failed.");
        }

        if (!data.questions || data.questions.length === 0) {
            throw new Error("No questions were generated by AI.");
        }

        generatedQuestions = data.questions;

        const questionHTML = data.questions.map((item, index) => `
            <div class="result-box">
                <h3>Question ${index + 1}</h3>
                <p><b>Question:</b> ${item.question}</p>
                <p><b>Expected Answer:</b> ${item.expected_answer}</p>
            </div>
        `).join("");

        result.innerHTML = `
            <h3>AI-Generated Questions</h3>
            <p><b>Domain:</b> ${data.domain}</p>
            <p><b>Category:</b> ${data.category}</p>
            <p><b>Question Type:</b> ${data.question_type}</p>
            <p><b>Questions Generated:</b> ${data.question_count}</p>
            ${questionHTML}
            <p><b>Answer Status:</b> ${data.answer_status}</p>
        `;

    } catch (error) {
        console.error("Question Generation Error:", error);
        result.innerHTML = `
            <div class="result-box">
                <h3>Question Generation Failed</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}


// =============================================
// RESULTS DASHBOARD
// =============================================


// =============================================
// EVALUATE MODELS PAGE
// =============================================

function evaluationPage() {

    return `

        <section class="page-heading">

            <h1>Evaluate AI Models</h1>

            <p>
                Select AI models for benchmarking.
            </p>

        </section>


        <section class="panel">

            <label>Select AI Models</label>

            <select id="modelChoice" multiple size="5">

                <option value="GPT Vision">
                    GPT Vision
                </option>

                <option value="Gemini Vision">
                    Gemini Vision
                </option>

                <option value="Claude Vision">
                    Claude Vision
                </option>

                <option value="Llama Vision">
                    Llama Vision
                </option>

                <option value="Other Vision Model">
                    Other Vision Model
                </option>

            </select>


            <p>
                Select multiple models using Ctrl + Click.
            </p>


            <button class="primary-button"
                onclick="evaluateModels()">

                Start Evaluation

            </button>


            <div id="evaluationResults"></div>

        </section>

    `;

}


// =============================================
// EVALUATE MODELS FUNCTION
// =============================================


async function evaluateModels() {
    const select = document.getElementById("modelChoice");
    const result = document.getElementById("evaluationResults");

    const selectedModels = Array.from(select.selectedOptions)
        .map(option => option.value);

    if (imageTotal === 0 || generatedImages.length === 0) {
        result.textContent = "First generate images.";
        return;
    }

    if (generatedQuestions.length === 0) {
        result.textContent = "First generate AI questions.";
        return;
    }

    if (selectedModels.length === 0) {
        result.textContent = "Please select Llama Vision.";
        return;
    }

    if (selectedModels.some(model => model !== "Llama Vision")) {
        result.textContent =
            "Currently, only Llama Vision is integrated. Please select Llama Vision only.";
        return;
    }

    const firstImage = generatedImages[0];

    const imageBase64 =
        firstImage.image_base64 ||
        (firstImage.data_uri
            ? firstImage.data_uri.split(",").pop()
            : null);

    if (!imageBase64) {
        result.textContent = "Image data is missing. Please generate images again.";
        return;
    }

    if (generatedQuestions.length > 20) {
        result.textContent = "Maximum 20 questions can be evaluated.";
        return;
    }

    modelsSelectedTotal = 1;

    result.innerHTML = `
        <div class="result-box">
            <h3>Evaluating with Llama Vision...</h3>
            <p>Please wait while the model processes your questions.</p>
        </div>
    `;

    try {
        const response = await fetch(
            "http://127.0.0.1:8000/evaluate-model",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    image_base64: imageBase64,
                    questions: generatedQuestions.map(item => ({
                        question: item.question,
                        expected_answer: item.expected_answer
                    }))
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Evaluation failed.");
        }

        const resultHTML = data.results.map((item, index) => `
            <div class="result-box">
                <h4>Question ${index + 1}</h4>
                <p><b>Question:</b> ${item.question || generatedQuestions[index].question}</p>
                <p><b>Expected Answer:</b> ${item.expected_answer || generatedQuestions[index].expected_answer}</p>
                <p><b>Predicted Answer:</b> ${item.predicted_answer || "Not available"}</p>
                <p><b>Similarity:</b> ${item.similarity_score}%</p>
<p><b>Status:</b> ${item.status}</p>
            </div>
        `).join("");

        result.innerHTML = `
            <div class="result-box">
                <h3>Evaluation Completed!</h3>
                <p><b>Model:</b> ${data.model_name}</p>
                <p><b>Total Questions:</b> ${data.total_questions}</p>
                <p><b>Exact Matches:</b> ${data.exact_matches}</p>
                <p><b>Accuracy:</b> ${data.accuracy}%</p>
                <p><b>Average Similarity:</b> ${data.average_similarity}%</p>
            </div>
            ${resultHTML}
        `;

    } catch (error) {
        console.error("Evaluation Error:", error);
        result.innerHTML = `
            <div class="result-box">
                <h3>Evaluation Failed</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}



   
function dashboardPage() {

    return `

        <section class="page-heading">

            <h1>Results Dashboard</h1>

            <p>
                Overview of your VisionBench project.
            </p>

        </section>


        <section class="stats-grid">

            <div class="feature-card">

                <h2>${imageTotal}</h2>

                <p>AI Generated Images</p>

            </div>


            <div class="feature-card">

                <h2>${questionTotal}</h2>

                <p>Demo Questions</p>

            </div>


            <div class="feature-card">

                <h2>${modelsSelectedTotal}</h2>

                <p>Selected Models</p>

            </div>

        </section>


        <section class="panel">

            <h2>Project Progress</h2>

            <p>
                AI Image Generation:
                ${imageTotal > 0 ? "Completed" : "Not Started"}
            </p>

            <p>
                Question Generation:
                ${questionTotal > 0 ? "Started" : "Not Started"}
            </p>

            <p>
                Model Selection:
                ${modelsSelectedTotal > 0 ? "Started" : "Not Started"}
            </p>

            <p>
                Actual Model Evaluation: Pending API Integration
            </p>

        </section>

    `;

}


// =============================================
// PAGE NAVIGATION
// =============================================

function openPage(page) {

    const content =
        document.getElementById("pageContent");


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
            .classList.remove("open");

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


    recentPages = recentPages.filter(
        item => item !== page
    );


    recentPages.unshift(page);

    recentPages = recentPages.slice(0, 5);


    localStorage.setItem(

        "visionRecentPages",

        JSON.stringify(recentPages)

    );


    renderRecent();

}


function renderRecent() {

    const recentList =
        document.getElementById("recentList");


    if (!recentList) return;


    const recentPages = JSON.parse(

        localStorage.getItem("visionRecentPages") || "[]"

    );


    recentList.innerHTML = "";


    recentPages.forEach(page => {

        if (!pageNames[page]) return;


        const button =
            document.createElement("button");


        button.className = "recent-item";

        button.textContent = "• " + pageNames[page];


        button.addEventListener("click", () => {

            openPage(page);

        });


        recentList.appendChild(button);

    });

}


// =============================================
// SIDEBAR MENU
// =============================================

const menuButton =
    document.getElementById("menuButton");

const sidebar =
    document.getElementById("sidebar");

const mainArea =
    document.querySelector(".main-area");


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

const themeButton =
    document.getElementById("themeButton");


function setTheme(isDark) {

    document.body.classList.toggle("dark", isDark);


    if (themeButton) {

        themeButton.textContent = isDark

            ? "☀️ Switch to Light Mode"

            : "🌙 Switch to Dark Mode";

    }


    localStorage.setItem(

        "visionTheme",

        isDark ? "dark" : "light"

    );

}


if (themeButton) {

    themeButton.addEventListener("click", () => {

        const isDark =
            !document.body.classList.contains("dark");

        setTheme(isDark);

    });

}


// =============================================
// INITIALIZE WEBSITE
// =============================================

const savedTheme =
    localStorage.getItem("visionTheme");


setTheme(savedTheme === "dark");


renderRecent();


document.querySelectorAll(".nav-link").forEach(button => {

    button.addEventListener("click", () => {

        openPage(button.dataset.page);

    });

});


openPage("home");