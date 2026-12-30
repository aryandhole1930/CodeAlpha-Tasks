
document.addEventListener("DOMContentLoaded", () => {
    const registerForm = document.getElementById("registerForm");
    const registerButton = document.getElementById("registerButton");
    const registerMessage = document.getElementById("registerMessage");

    const REGISTER_API_URL = "http://127.0.0.1:8000/api/users/register/";

    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        registerButton.disabled = true;
        registerButton.textContent = "Creating Account...";
        registerMessage.textContent = "";
        registerMessage.className = "";

        const formData = {
            first_name: document.getElementById("first_name").value.trim(),
            last_name: document.getElementById("last_name").value.trim(),
            username: document.getElementById("username").value.trim(),
            email: document.getElementById("email").value.trim(),
            phone: document.getElementById("phone").value.trim(),
            password: document.getElementById("password").value
        };

        try {
            const response = await fetch(REGISTER_API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (!response.ok) {
                const errors = Object.entries(data)
                    .map(([field, messages]) => {
                        const message = Array.isArray(messages)
                            ? messages.join(" ")
                            : messages;

                        return `${field}: ${message}`;
                    })
                    .join(" ");

                throw new Error(errors || "Registration failed.");
            }

            registerMessage.textContent =
                "Registration successful! Redirecting to login...";

            registerMessage.className = "success-message";

            registerForm.reset();

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);

        } catch (error) {
            registerMessage.textContent = error.message;
            registerMessage.className = "error-message";

        } finally {
            registerButton.disabled = false;
            registerButton.textContent = "Create Account";
        }
    });
});
