
// ======================================
// 1. Mobile Navigation Menu
// ======================================

const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");

menuToggle.addEventListener("click", function () {

    const isOpen = navLinks.classList.toggle("active");

    menuToggle.textContent = isOpen ? "✕" : "☰";

    menuToggle.setAttribute("aria-expanded", isOpen);
});


// Close mobile menu when a link is clicked

document.querySelectorAll(".nav-links a").forEach(link => {

    link.addEventListener("click", function () {

        navLinks.classList.remove("active");

        menuToggle.textContent = "☰";

        menuToggle.setAttribute("aria-expanded", "false");

    });

});


// ======================================
// 2. Active Navigation Link on Scroll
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
// 3. Project Filtering
// ======================================

const filterButtons = document.querySelectorAll(".filter-btn");

const projectCards = document.querySelectorAll(".project-card");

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

        const filter = this.getAttribute("data-filter");

        projectCards.forEach(card => {

            const category = card.getAttribute("data-category");

            if (filter === "all" || filter === category) {

                card.hidden = false;

            } else {

                card.hidden = true;

            }

        });

    });

});


// ======================================
// 4. Contact Form Validation
// ======================================

const contactForm = document.getElementById("contact-form");

const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const messageInput = document.getElementById("message");

const formStatus = document.getElementById("form-status");


// Display validation error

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


// Remove validation error

function clearError(input) {

    const errorElement = document.getElementById(
        input.id + "-error"
    );

    errorElement.textContent = "";

    input.classList.remove("invalid");

    input.setAttribute("aria-invalid", "false");

}


// Validate email format

function isValidEmail(email) {

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return emailPattern.test(email);

}


// Form submission

contactForm.addEventListener("submit", function (event) {

    event.preventDefault();

    let isValid = true;

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const message = messageInput.value.trim();

    formStatus.textContent = "";
    formStatus.className = "";

    // Name validation

    if (name === "") {

        showError(nameInput, "Please enter your name.");
        isValid = false;

    } else if (name.length < 2) {

        showError(nameInput, "Name must contain at least 2 characters.");
        isValid = false;

    } else {

        clearError(nameInput);

    }


    // Email validation

    if (email === "") {

        showError(emailInput, "Please enter your email.");
        isValid = false;

    } else if (!isValidEmail(email)) {

        showError(emailInput, "Please enter a valid email address.");
        isValid = false;

    } else {

        clearError(emailInput);

    }


    // Message validation

    if (message === "") {

        showError(messageInput, "Please enter your message.");
        isValid = false;

    } else if (message.length < 10) {

        showError(messageInput, "Message must contain at least 10 characters.");
        isValid = false;

    } else {

        clearError(messageInput);

    }


    // Display validation result

    if (isValid) {

        formStatus.textContent =
            "Message validated successfully! Email delivery is not configured yet.";

        formStatus.className = "success";

    } else {

        formStatus.textContent =
            "Please correct the errors above.";

        formStatus.className = "failure";

        const firstInvalid = contactForm.querySelector(".invalid");

        if (firstInvalid) {
            firstInvalid.focus();
        }

    }

});


// ======================================
// 5. Clear Errors While Typing
// ======================================

[nameInput, emailInput, messageInput].forEach(input => {

    input.addEventListener("input", function () {

        clearError(input);

        formStatus.textContent = "";

        formStatus.className = "";

    });

});


// ======================================
// 6. Dynamic Footer Year
// ======================================

const footerText = document.querySelector("footer p");

const currentYear = new Date().getFullYear();

footerText.textContent =
    `© ${currentYear} Yash Devkar. All Rights Reserved.`;


// ======================================
// 7. Website Loading Confirmation
// ======================================

console.log("Yash Devkar Portfolio loaded successfully!");
