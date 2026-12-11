
// ======================================
// 1. Backend API Configuration
// ======================================

const API_URL = "https://yash-portfolio-8ecx.onrender.com/api";


// ======================================
// 2. Mobile Navigation Menu
// ======================================

const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");

menuToggle.addEventListener("click", function () {
    const isOpen = navLinks.classList.toggle("active");

    menuToggle.textContent = isOpen ? "✕" : "☰";
    menuToggle.setAttribute("aria-expanded", isOpen);
});

document.querySelectorAll(".nav-links a").forEach(link => {
    link.addEventListener("click", function () {
        navLinks.classList.remove("active");
        menuToggle.textContent = "☰";
        menuToggle.setAttribute("aria-expanded", "false");
    });
});


// ======================================
// 3. Active Navigation Link on Scroll
// ======================================

const sections = document.querySelectorAll("section[id]");
const navigationLinks = document.querySelectorAll(".nav-links a");

function updateActiveLink() {
    let current = "";

    sections.forEach(section => {
        const sectionTop = section.offsetTop - 120;

        if (window.scrollY >= sectionTop) {
            current = section.getAttribute("id");
        }
    });

    navigationLinks.forEach(link => {
        link.classList.remove("active");

        if (link.getAttribute("href") === "#" + current) {
            link.classList.add("active");
        }
    });
}

window.addEventListener("scroll", updateActiveLink);

updateActiveLink();


// ======================================
// 4. Project Filtering
// ======================================

const filterButtons = document.querySelectorAll(".filter-btn");

function filterProjects(filter) {
    const projectCards = document.querySelectorAll(".project-card");

    projectCards.forEach(card => {
        const category = card.getAttribute("data-category");

        card.hidden = !(filter === "all" || filter === category);
    });
}

filterButtons.forEach(button => {

    button.setAttribute(
        "aria-pressed",
        button.classList.contains("active")
    );

    button.addEventListener("click", function () {

        filterButtons.forEach(btn => {
            btn.classList.remove("active");
            btn.setAttribute("aria-pressed", "false");
        });

        this.classList.add("active");
        this.setAttribute("aria-pressed", "true");

        filterProjects(this.getAttribute("data-filter"));
    });
});


// ======================================
// 5. Contact Form Configuration
// ======================================

const contactForm = document.getElementById("contact-form");

const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const subjectInput = document.getElementById("subject");
const messageInput = document.getElementById("message");

const formStatus = document.getElementById("form-status");

const submitButton = contactForm.querySelector(
    'button[type="submit"]'
);


// ======================================
// 6. Validation Functions
// ======================================

function showError(input, message) {

    const errorElement = document.getElementById(
        input.id + "-error"
    );

    errorElement.textContent = message;

    input.classList.add("invalid");

    input.setAttribute("aria-invalid", "true");

    input.setAttribute(
        "aria-describedby",
        input.id + "-error"
    );
}

function clearError(input) {

    const errorElement = document.getElementById(
        input.id + "-error"
    );

    errorElement.textContent = "";

    input.classList.remove("invalid");

    input.setAttribute("aria-invalid", "false");
}

function isValidEmail(email) {

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return emailPattern.test(email);
}


// ======================================
// 7. Contact Form Submission
// ======================================

contactForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    let isValid = true;

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const subject = subjectInput.value.trim();
    const message = messageInput.value.trim();

    formStatus.textContent = "";
    formStatus.className = "";

    // Name validation

    if (name.length < 2 || name.length > 2000) {
        showError(nameInput, "Enter a name between 2 and 2000 characters.");
        isValid = false;
    } else {
        clearError(nameInput);
    }

    // Email validation

    if (!isValidEmail(email) || email.length > 2000) {
        showError(emailInput, "Please enter a valid email address.");
        isValid = false;
    } else {
        clearError(emailInput);
    }

    // Subject validation

    if (subject.length < 3 || subject.length > 2000) {
        showError(subjectInput, "Enter a subject between 3 and 2000 characters.");
        isValid = false;
    } else {
        clearError(subjectInput);
    }

    // Message validation

    if (message.length < 10 || message.length > 2000) {
        showError(messageInput, "Enter a message between 10 and 2000 characters.");
        isValid = false;
    } else {
        clearError(messageInput);
    }

    // Stop if validation fails

    if (!isValid) {

        formStatus.textContent =
            "Please correct the errors above.";

        formStatus.className = "failure";

        const firstInvalid = contactForm.querySelector(".invalid");

        if (firstInvalid) {
            firstInvalid.focus();
        }

        return;
    }

    // Send message to backend

    submitButton.disabled = true;
    submitButton.textContent = "Sending...";

    try {

        const response = await fetch(`${API_URL}/contact`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                name: name,
                email: email,
                subject: subject,
                message: message
            })

        });

        const result = await response.json();

        if (response.ok && result.success) {

            formStatus.textContent =
                "Your message has been submitted successfully!";

            formStatus.className = "success";

            contactForm.reset();

        } else {

            formStatus.textContent =
                result.message || "Failed to submit message.";

            formStatus.className = "failure";
        }

    } catch (error) {

        console.error(error);

        formStatus.textContent =
            "Unable to send message. Please check the server connection.";

        formStatus.className = "failure";

    } finally {

        submitButton.disabled = false;
        submitButton.textContent = "Send Message";
    }

});


// ======================================
// 8. Clear Errors While Typing
// ======================================

[nameInput, emailInput, subjectInput, messageInput].forEach(input => {

    input.addEventListener("input", function () {

        clearError(input);

        formStatus.textContent = "";
        formStatus.className = "";
    });

});


// ======================================
// 9. Dynamic Footer Year
// ======================================

const footerText = document.querySelector("footer p");

const currentYear = new Date().getFullYear();

footerText.textContent =
    `© ${currentYear} Yash Devkar. All Rights Reserved.`;


// ======================================
// 10. Website Loading Confirmation
// ======================================

console.log("Yash Devkar Portfolio loaded successfully!");

// ======================================
// 11. Load Projects from Backend
// ======================================

async function loadProjects() {

    const projectContainer = document.querySelector(
        ".projects-container"
    );

    try {

        const response = await fetch(`${API_URL}/projects`);

        const result = await response.json();

        if (!response.ok || !result.success ||
            !Array.isArray(result.data)) {
            throw new Error("Failed to load projects");
        }

        const fragment = document.createDocumentFragment();

        // Display projects in ascending ID order
        const projects = [...result.data].sort(
            (a, b) => a.id - b.id
        );

        projects.forEach(project => {

            let icon = "💻";
            let color = "blue";
            let category = "web";

            const title = project.title.toLowerCase();

            if (title.includes("kisanai")) {

                icon = "🌱";
                color = "green";
                category = "ai";

            } else if (title.includes("ecobag")) {

                icon = "🛍️";
                color = "blue";

            } else if (title.includes("gym")) {

                icon = "🏋️";
                color = "orange";

            } else if (title.includes("interview")) {

                icon = "🤖";
                color = "purple";
                category = "ai";

            } else if (/\bAI\b/i.test(project.technologies)) {

                icon = "🤖";
                color = "purple";
                category = "ai";
            }

            // Create project card
            const card = document.createElement("div");

            card.className = "project-card";
            card.dataset.category = category;

            // Project banner
            const banner = document.createElement("div");

            banner.className = `project-banner ${color}`;
            banner.textContent = icon;

            // Project content
            const content = document.createElement("div");

            content.className = "project-content";

            const heading = document.createElement("h3");
            heading.textContent = project.title;

            const description = document.createElement("p");
            description.textContent = project.description;

            const tags = document.createElement("div");
            tags.className = "skill-tags";

            project.technologies.split(",").forEach(tech => {

                if (!tech.trim()) return;

                const span = document.createElement("span");
                span.textContent = tech.trim();

                tags.appendChild(span);
            });

            content.append(heading, description, tags);

            // Safely add project links
            function addLink(url, label) {

                if (!url) return;

                try {

                    const parsed = new URL(url);

                    if (!["http:", "https:"].includes(parsed.protocol)) {
                        return;
                    }

                    const link = document.createElement("a");

                    link.href = parsed.href;
                    link.className = "btn";
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";
                    link.textContent = label;

                    content.appendChild(link);

                } catch {
                    // Ignore invalid URLs
                }
            }

            addLink(project.live_url, "Live Demo");
            addLink(project.github_url, "GitHub");

            card.append(banner, content);

            fragment.appendChild(card);

        });

        if (projects.length === 0) {

            const message = document.createElement("p");
            message.textContent = "No projects available yet.";

            fragment.appendChild(message);
        }

        projectContainer.replaceChildren(fragment);

        // Preserve the selected project filter
        const activeFilter = document.querySelector(
            ".filter-btn.active"
        );

        filterProjects(
            activeFilter?.dataset.filter || "all"
        );

        console.log("Projects loaded successfully from database");

    } catch (error) {

        console.error("Error loading projects:", error);

        // Existing HTML project cards remain visible
        // if the backend is unavailable.
    }
}

// Load projects when the website opens
loadProjects();
// ======================================
// Dynamic Authentication Navigation
// ======================================

const navLogin = document.getElementById("nav-login");
const navRegister = document.getElementById("nav-register");
const navAccount = document.getElementById("nav-account");
const navLogout = document.getElementById("nav-logout");

const navLogoutBtn = document.getElementById("nav-logout-btn");

function updateAuthNavigation(isLoggedIn) {

    navLogin.hidden = isLoggedIn;
    navRegister.hidden = isLoggedIn;

    navAccount.hidden = !isLoggedIn;
    navLogout.hidden = !isLoggedIn;
}

async function checkLoginStatus() {

    try {

        const response = await fetch("/api/auth/profile", {
            credentials: "same-origin",
            cache: "no-store"
        });

        const result = await response.json();

        updateAuthNavigation(response.ok && result.success);

    } catch (error) {

        updateAuthNavigation(false);

        console.error("Session check failed:", error);
    }
}

if (navLogin && navRegister && navAccount &&
    navLogout && navLogoutBtn) {

    checkLoginStatus();

    window.addEventListener("pageshow", checkLoginStatus);

    navLogoutBtn.addEventListener("click", async () => {

        navLogoutBtn.disabled = true;

        try {

            const response = await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "same-origin"
            });

            if (response.ok || response.status === 401) {

                window.location.replace("login.html");

            } else {

                alert("Logout failed. Please try again.");
            }

        } catch (error) {

            alert("Unable to connect to the server.");

        } finally {

            navLogoutBtn.disabled = false;
        }
    });
}