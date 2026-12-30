
const LOGIN_API_URL = "http://127.0.0.1:8000/api/users/login/";

document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("loginForm");
    const loginButton = document.getElementById("loginButton");
    const loginMessage = document.getElementById("loginMessage");

    if (!loginForm) return;

    loginForm.addEventListener("submit", async event => {
        event.preventDefault();

        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;

        if (!username || !password) {
            loginMessage.textContent = "Please enter your username and password.";
            return;
        }

        try {
            loginButton.disabled = true;
            loginButton.textContent = "Logging in...";
            loginMessage.textContent = "";

            const response = await fetch(LOGIN_API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username: username,
                    password: password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.non_field_errors?.[0] ||
                    data.detail ||
                    "Invalid username or password."
                );
            }

            saveLoginData(data);

            loginMessage.textContent = "Login successful! Redirecting...";

            window.location.href = "../home.html";

        } catch (error) {
            console.error("Login error:", error);
            loginMessage.textContent = error.message;

        } finally {
            loginButton.disabled = false;
            loginButton.textContent = "Login";
        }
    });
});
