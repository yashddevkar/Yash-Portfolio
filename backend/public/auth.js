// ======================================
// 1. API Configuration
// ======================================

const API_URL = "/api/auth";

async function apiRequest(endpoint, method = "GET", data = null) {

    const options = {
        method,
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json"
        },
        cache: "no-store"
    };

    if (data !== null) {
        options.body = JSON.stringify(data);
    }

    const response = await fetch(
        `${API_URL}${endpoint}`,
        options
    );

    const result = await response.json();

    if (!response.ok || !result.success) {

        const error = new Error(
            result.message || "Something went wrong."
        );

        error.status = response.status;

        throw error;
    }

    return result;
}


// ======================================
// 2. Helper Functions
// ======================================

function showMessage(id, message, success = false) {

    const element = document.getElementById(id);

    if (!element) return;

    element.textContent = message;

    element.className = success ? "success" : "failure";
}

function setLoading(form, loading) {

    const button = form.querySelector(
        "button[type='submit']"
    );

    if (!button) return;

    if (loading) {

        button.dataset.originalText = button.textContent;

        button.textContent = "Please wait...";

        button.disabled = true;

    } else {

        button.textContent = button.dataset.originalText;

        button.disabled = false;
    }
}

function getValue(id) {

    return document.getElementById(id).value;
}


// ======================================
// 3. User Registration
// ======================================

const registerForm = document.getElementById(
    "register-form"
);

if (registerForm) {

    registerForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const name = getValue("name").trim();
        const email = getValue("email").trim();
        const password = getValue("password");

        const confirmPassword = getValue("confirm-password");

        if (password !== confirmPassword) {

            showMessage(
                "form-message",
                "Passwords do not match."
            );

            return;
        }

        setLoading(registerForm, true);

        try {

            const result = await apiRequest(
                "/register",
                "POST",
                { name, email, password }
            );

            showMessage(
                "form-message",
                result.message,
                true
            );

            registerForm.reset();

            setTimeout(() => {
                window.location.replace("login.html");
            }, 1500);

        } catch (error) {

            showMessage("form-message", error.message);

        } finally {

            setLoading(registerForm, false);
        }
    });
}


// ======================================
// 4. User Login
// ======================================

const loginForm = document.getElementById("login-form");

if (loginForm) {

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const email = getValue("email").trim();
        const password = getValue("password");

        setLoading(loginForm, true);

        try {

            const result = await apiRequest(
                "/login",
                "POST",
                { email, password }
            );

            showMessage(
                "form-message",
                result.message,
                true
            );

            loginForm.reset();

            window.location.replace("index.html");

        } catch (error) {

            showMessage("form-message", error.message);

        } finally {

            setLoading(loginForm, false);
        }
    });
}


// ======================================
// 5. Protected Dashboard
// ======================================

const dashboard = document.getElementById(
    "dashboard-content"
);

async function loadDashboard() {

    const loadingMessage = document.getElementById(
        "loading-message"
    );

    dashboard.hidden = true;

    loadingMessage.hidden = false;

    loadingMessage.textContent = "Loading your dashboard...";

    try {

        const result = await apiRequest("/profile");

        const user = result.user || result.data;

        if (!user) {
            throw new Error("Unable to load user profile.");
        }

        document.getElementById("user-name")
            .textContent = user.name;

        document.getElementById("user-email")
            .textContent = user.email;

        document.getElementById("user-role")
            .textContent = user.role;

        loadingMessage.hidden = true;

        dashboard.hidden = false;

    } catch (error) {

        if (error.status === 401) {

            window.location.replace("login.html");

        } else {

            loadingMessage.textContent =
                "Unable to load dashboard. Please refresh.";
        }
    }
}

if (dashboard) {

    loadDashboard();

    window.addEventListener("pageshow", (event) => {

        if (event.persisted) {
            clearRecoveryCode();
            loadDashboard();
        }
    });
}


// ======================================
// 6. User Logout
// ======================================

const logoutButton = document.getElementById(
    "logout-btn"
);

if (logoutButton) {

    logoutButton.addEventListener("click", async () => {

        logoutButton.disabled = true;

        try {

            await apiRequest("/logout", "POST");

            clearRecoveryCode();

            window.location.replace("login.html");

        } catch (error) {

            if (error.status === 401) {

                window.location.replace("login.html");

            } else {

                showMessage(
                    "dashboard-message",
                    error.message
                );
            }

        } finally {

            logoutButton.disabled = false;
        }
    });
}


// ======================================
// 7. Change Password
// ======================================

const changePasswordForm = document.getElementById(
    "change-password-form"
);

if (changePasswordForm) {

    changePasswordForm.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            const currentPassword =
                getValue("current-password");

            const newPassword =
                getValue("new-password");

            const confirmPassword =
                getValue("confirm-password");

            if (newPassword !== confirmPassword) {

                showMessage(
                    "password-message",
                    "Passwords do not match."
                );

                return;
            }

            setLoading(changePasswordForm, true);

            try {

                const result = await apiRequest(
                    "/change-password",
                    "POST",
                    {
                        currentPassword,
                        newPassword,
                        confirmPassword
                    }
                );

                showMessage(
                    "password-message",
                    result.message + " Please login again.",
                    true
                );

                changePasswordForm.reset();

                clearRecoveryCode();

                setTimeout(() => {

                    window.location.replace("login.html");

                }, 1500);

            } catch (error) {

                showMessage(
                    "password-message",
                    error.message
                );

            } finally {

                setLoading(changePasswordForm, false);
            }
        }
    );
}


// ======================================
// 8. Generate Recovery Code
// ======================================

function clearRecoveryCode() {

    const code = document.getElementById("recovery-code");

    const result = document.getElementById("recovery-result");

    if (code) code.textContent = "";

    if (result) result.hidden = true;
}

const recoveryForm = document.getElementById(
    "recovery-form"
);

if (recoveryForm) {

    recoveryForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const currentPassword =
            getValue("recovery-password");

        clearRecoveryCode();

        setLoading(recoveryForm, true);

        try {

            const result = await apiRequest(
                "/generate-recovery-code",
                "POST",
                { currentPassword }
            );

            document.getElementById("recovery-code")
                .textContent = result.recoveryCode;

            document.getElementById("recovery-result")
                .hidden = false;

            showMessage(
                "recovery-message",
                result.message,
                true
            );

            recoveryForm.reset();

        } catch (error) {

            showMessage(
                "recovery-message",
                error.message
            );

        } finally {

            setLoading(recoveryForm, false);
        }
    });
}


// ======================================
// 9. Reset Forgotten Password
// ======================================

const resetPasswordForm = document.getElementById(
    "reset-password-form"
);

if (resetPasswordForm) {

    resetPasswordForm.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            const email = getValue("email").trim();

            const recoveryCode =
                getValue("recovery-code").trim();

            const newPassword =
                getValue("new-password");

            const confirmPassword =
                getValue("confirm-password");

            if (newPassword !== confirmPassword) {

                showMessage(
                    "form-message",
                    "Passwords do not match."
                );

                return;
            }

            setLoading(resetPasswordForm, true);

            try {

                const result = await apiRequest(
                    "/reset-password",
                    "POST",
                    {
                        email,
                        recoveryCode,
                        newPassword,
                        confirmPassword
                    }
                );

                showMessage(
                    "form-message",
                    result.message,
                    true
                );

                resetPasswordForm.reset();

                setTimeout(() => {

                    window.location.replace("login.html");

                }, 1500);

            } catch (error) {

                showMessage(
                    "form-message",
                    error.message
                );

            } finally {

                setLoading(resetPasswordForm, false);
            }
        }
    );
}


// ======================================
// 10. Page Cleanup
// ======================================

window.addEventListener("pagehide", () => {

    clearRecoveryCode();

    if (dashboard) {
        dashboard.hidden = true;
    }
});

console.log("Authentication frontend loaded successfully.");