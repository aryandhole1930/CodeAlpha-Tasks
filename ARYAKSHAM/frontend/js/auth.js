
const API_BASE_URL = "http://127.0.0.1:8000/api";

// Save login information
function saveLoginData(data) {
    if (!data || !data.token || !data.user) {
        throw new Error("Invalid login response.");
    }

    localStorage.setItem("authToken", data.token);
    localStorage.setItem("currentUser", JSON.stringify(data.user));
}

// Get stored authentication token
function getAuthToken() {
    return localStorage.getItem("authToken");
}

// Get logged-in user information
function getCurrentUser() {
    const userData = localStorage.getItem("currentUser");

    if (!userData) {
        return null;
    }

    try {
        return JSON.parse(userData);
    } catch (error) {
        console.error("Unable to read user information:", error);
        return null;
    }
}

// Check whether a user is logged in
function isLoggedIn() {
    return Boolean(getAuthToken() && getCurrentUser());
}

// Remove login information

function logoutUser() {
    localStorage.removeItem("authToken");
    localStorage.removeItem("currentUser");

    window.location.href = "/frontend/pages/login.html";

}


// Update account link according to login status

function updateAccountLink() {
    const accountLink = document.getElementById("accountLink");
    const logoutButton = document.getElementById("logoutButton");

    if (isLoggedIn()) {
        const user = getCurrentUser();

        if (accountLink) {
            accountLink.textContent = user.first_name || user.username;
            accountLink.href = "#";
            accountLink.title = "Your account";

            // Username will no longer trigger logout.
            accountLink.onclick = function(event) {
                event.preventDefault();
            };
        }

        if (logoutButton) {
            logoutButton.hidden = false;
            logoutButton.onclick = logoutUser;
        }

    } else {
        if (accountLink) {
            accountLink.textContent = "Account";
            accountLink.href = "/frontend/pages/login.html";
            accountLink.title = "Login to your account";
            accountLink.onclick = null;
        }

        if (logoutButton) {
            logoutButton.hidden = true;
            logoutButton.onclick = null;
        }
    }
}


document.addEventListener("DOMContentLoaded", updateAccountLink);
