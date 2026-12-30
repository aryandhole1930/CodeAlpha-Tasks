
/* =================================
   SOCIO AUTHENTICATION
================================= */

// LOGIN
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const message = document.getElementById("authMessage");
    const loginButton = document.getElementById("loginButton");

    // Handle redirect after successful registration
    const params = new URLSearchParams(window.location.search);

    if (params.get("registered") === "1") {
        emailInput.value = params.get("email") || "";
        message.style.color = "#4ade80";
        message.textContent = "Account created successfully! Please sign in.";
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        message.textContent = "";
        loginButton.disabled = true;
        loginButton.textContent = "Signing in...";

        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Login failed.");
            }

            if (!data.token || !data.user) {
                throw new Error("The server returned an incomplete login response.");
            }

           localStorage.setItem("authToken", data.token);
localStorage.setItem("user", JSON.stringify(data.user));

            message.style.color = "#4ade80";
            message.textContent = "Login successful! Redirecting...";

            setTimeout(() => {
                window.location.href = "home.html";
            }, 700);

        } catch (error) {
            message.style.color = "#fb7185";
            message.textContent = error.message;

        } finally {
            loginButton.disabled = false;
            loginButton.textContent = "Sign In";
        }
    });
}


// REGISTRATION
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    const fullNameInput = document.getElementById("full_name");
    const usernameInput = document.getElementById("username");
    const emailInput = document.getElementById("registerEmail");
    const passwordInput = document.getElementById("registerPassword");
    const confirmInput = document.getElementById("confirmPassword");

    const message = document.getElementById("registerMessage");
    const registerButton = document.getElementById("registerButton");

    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const full_name = fullNameInput.value.trim();
        const username = usernameInput.value.trim().toLowerCase();
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const confirmPassword = confirmInput.value;

        message.textContent = "";

        if (password.length < 8 || password.length > 72) {
            message.textContent = "Password must be between 8 and 72 characters.";
            return;
        }

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match.";
            confirmInput.focus();
            return;
        }

        if (!/^[a-zA-Z0-9_]{3,50}$/.test(username)) {
            message.textContent = "Username must contain 3–50 letters, numbers or underscores.";
            usernameInput.focus();
            return;
        }

        registerButton.disabled = true;
        registerButton.textContent = "Creating account...";

        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    full_name,
                    username,
                    email,
                    password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Registration failed.");
            }

            message.style.color = "#4ade80";
            message.textContent = "Account created! Redirecting to sign in...";

            setTimeout(() => {
                window.location.href =
                    `login.html?registered=1&email=${encodeURIComponent(email)}`;
            }, 1000);

        } catch (error) {
            message.style.color = "#fb7185";
            message.textContent = error.message;

        } finally {
            registerButton.disabled = false;
            registerButton.textContent = "Create Account";
        }
    });
}


// SHOW / HIDE PASSWORD
document.querySelectorAll("[data-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
        const input = document.getElementById(button.dataset.toggle);

        if (!input) return;

        const showPassword = input.type === "password";

        input.type = showPassword ? "text" : "password";
        button.textContent = showPassword ? "HIDE" : "SHOW";
    });
});
