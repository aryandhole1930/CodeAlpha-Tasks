
const PRODUCT_API_URL = "http://127.0.0.1:8000/api/products/";

function escapeProductHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function formatProductPrice(price) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(price));
}

function getProductImageURL(product) {
    if (!product.image) return "";
    return product.image;
}

async function loadProductDetails() {
    const container = document.getElementById("productDetails");
    const breadcrumb = document.getElementById("breadcrumbProduct");
    const productId = new URLSearchParams(window.location.search).get("id");

    if (!productId || !/^\d+$/.test(productId)) {
        container.innerHTML = `
            <p class="loading-message">
                Invalid product. Please return to the products page.
                <a href="products.html">Browse products</a>
            </p>`;
        return;
    }

    try {
        const response = await fetch(`${PRODUCT_API_URL}${productId}/`);

        if (!response.ok) {
            throw new Error(response.status === 404
                ? "Product not found."
                : "Unable to load product details.");
        }

        const product = await response.json();

        if (breadcrumb) breadcrumb.textContent = product.name;

        const imageURL = getProductImageURL(product);
        const stock = Number(product.stock);
        const available = product.is_available && stock > 0;

        container.innerHTML = `
            <div class="product-details-layout">
                <div class="product-details-image">
                    ${imageURL
                        ? `<img src="${escapeProductHTML(imageURL)}"
                                alt="${escapeProductHTML(product.name)}">`
                        : `<div class="product-image-placeholder">Image not available</div>`
                    }
                </div>

                <div class="product-details-info">
                    <span class="product-category">
                        ${escapeProductHTML(product.category_name || "General")}
                    </span>

                    <h1>${escapeProductHTML(product.name)}</h1>

                    <p class="product-details-description">
                        ${escapeProductHTML(product.description)}
                    </p>

                    <h2 class="product-details-price">
                        ${formatProductPrice(product.price)}
                    </h2>

                    <p class="product-details-stock">
                        ${available
                            ? `In Stock (${stock} available)`
                            : "Currently Out of Stock"}
                    </p>

                    ${available ? `
                        <div class="product-quantity">
                            <label for="productQuantity">Quantity:</label>
                            <input
                                type="number"
                                id="productQuantity"
                                min="1"
                                max="${stock}"
                                value="1"
                            >
                        </div>

                        <div class="product-details-actions">
                            <button
                                type="button"
                                id="addToCartButton"
                                class="btn-primary"
                            >
                                Add to Cart
                            </button>

                            <button
                                type="button"
                                id="buyNowButton"
                                class="btn-primary"
                            >
                                Buy Now
                            </button>
                        </div>
                    ` : ""}

                    <p id="cartMessage" role="status"></p>
                </div>
            </div>`;

        if (available) {
            document.getElementById("addToCartButton")
                .addEventListener("click", () => handleAddToCart(product));

            document.getElementById("buyNowButton")
                .addEventListener("click", () => handleBuyNow(product));
        }

    } catch (error) {
        console.error("Product details error:", error);

        container.innerHTML = `
            <p class="loading-message">
                ${escapeProductHTML(error.message)}
                <br>
                <a href="products.html">Return to products</a>
            </p>`;
    }
}

function getSelectedQuantity(product) {
    const quantityInput = document.getElementById("productQuantity");
    const quantity = Number(quantityInput.value);
    const message = document.getElementById("cartMessage");

    if (!Number.isInteger(quantity) || quantity < 1) {
        message.textContent = "Please enter a valid quantity.";
        return null;
    }

    if (quantity > Number(product.stock)) {
        message.textContent = "Requested quantity exceeds available stock.";
        return null;
    }

    return quantity;
}


function requireLogin() {
    if (localStorage.getItem("authToken")) {
        return true;
    }

    // Avoid creating duplicate dialogs
    if (document.getElementById("loginRequiredModal")) {
        return false;
    }

    const modal = document.createElement("div");
    modal.id = "loginRequiredModal";
    modal.className = "login-modal-overlay";

    modal.innerHTML = `
        <div class="login-modal" role="dialog"
             aria-modal="true"
             aria-labelledby="loginModalTitle">

            <span class="login-modal-brand">आर्यक्षम</span>

            <span class="login-modal-eyebrow">
                A LITTLE REMINDER
            </span>

            <h2 id="loginModalTitle">
                Sign in to continue<span>.</span>
            </h2>

            <p>
                Please sign in to add this piece to your bag
                and continue your shopping experience.
            </p>

            <div class="login-modal-actions">
                <button type="button" id="cancelLoginModal">
                    CANCEL
                </button>

                <button type="button" id="confirmLoginModal">
                    SIGN IN
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("cancelLoginModal")
        .addEventListener("click", () => {
            modal.remove();
        });

    document.getElementById("confirmLoginModal")
        .addEventListener("click", () => {
            window.location.href = "login.html";
        });

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            modal.remove();
        }
    });

    return false;
}


async function handleAddToCart(product) {
    const quantity = getSelectedQuantity(product);
    if (quantity === null) return;

    if (!requireLogin()) return;

    const addButton = document.getElementById("addToCartButton");
    const message = document.getElementById("cartMessage");

    try {
        addButton.disabled = true;
        addButton.textContent = "Adding...";

        await addToCart(product.id, quantity);
        await updateCartCount();

        message.textContent = "Product successfully added to your bag!";
        addButton.textContent = "Added to Bag";

    } catch (error) {
        console.error("Add to cart error:", error);
        message.textContent = error.message;
        addButton.textContent = "Add to Cart";

    } finally {
        addButton.disabled = false;
    }
}

function handleBuyNow(product) {
    const quantity = getSelectedQuantity(product);
    if (quantity === null) return;

    if (!requireLogin()) return;

    const checkoutData = new URLSearchParams({
        buy_now: "true",
        product_id: String(product.id),
        quantity: String(quantity)
    });

    window.location.href = `checkout.html?${checkoutData.toString()}`;
}

document.addEventListener("DOMContentLoaded", loadProductDetails);
