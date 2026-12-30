
document.addEventListener("DOMContentLoaded", () => {
    loadCartPage();
});

const CART_PAGE_API = "http://127.0.0.1:8000/api/cart/";

async function loadCartPage() {
    const cartContent = document.getElementById("cartContent");
    const cartMessage = document.getElementById("cartMessage");

    try {
        const token = localStorage.getItem("authToken");

        if (!token) {
            cartContent.innerHTML = `
                <p>Please log in to view your shopping cart.</p>
                <a href="login.html" class="primary-btn">Login</a>
            `;
            return;
        }

        const response = await fetch(CART_PAGE_API, {
            headers: {
                "Authorization": `Token ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Unable to load your cart.");
        }

        renderCart(data);
        updateCartCount();

    } catch (error) {
        cartMessage.textContent = error.message;
        console.error("Cart loading error:", error);
    }
}

function renderCart(cart) {
    const cartContent = document.getElementById("cartContent");
    const items = cart.items || [];

    if (items.length === 0) {
        cartContent.innerHTML = `
            <div class="empty-cart">
                <h2>Your Bag is empty</h2>
                <p>Looks like you haven't added anything to your cart yet.</p>
                <a href="products.html" class="primary-btn">Continue Shopping</a>
            </div>
        `;
        return;
    }

    const cartItemsHTML = items.map(item => {
        const product = item.product || item;
        const productName = product.name || "Product";
        const productImage = product.image
            ? (product.image.startsWith("http")
                ? product.image
                : `http://127.0.0.1:8000${product.image}`)
            : "../assets/images/placeholder.png";

        const quantity = Number(item.quantity) || 1;
        const price = Number(product.price) || 0;
        const itemId = item.id;

        return `
            <div class="cart-item" data-item-id="${itemId}">
                <img src="${productImage}" alt="${productName}"
                     class="cart-item-image">

                <div class="cart-item-details">
                    <h3>${productName}</h3>
                    <p>Price: ₹${price.toFixed(2)}</p>

                    <div class="cart-quantity">
                        <button type="button" class="quantity-decrease"
                                data-id="${itemId}">−</button>

                        <span>${quantity}</span>

                        <button type="button" class="quantity-increase"
                                data-id="${itemId}">+</button>
                    </div>

                    <button type="button" class="remove-cart-item"
                            data-id="${itemId}">Remove</button>
                </div>

                <strong>₹${Number(item.subtotal || 0).toFixed(2)}</strong>
            </div>
        `;
    }).join("");

    cartContent.innerHTML = `
        <div class="cart-items">
            ${cartItemsHTML}
        </div>

        <div class="cart-summary">
            <h2>Order Summary</h2>
            <p>Total: <strong>₹${Number(cart.total || 0).toFixed(2)}</strong></p>
            <a href="checkout.html" class="primary-btn">Proceed to Checkout</a>
        </div>
    `;

    attachCartEvents();
}

function attachCartEvents() {
    document.querySelectorAll(".quantity-increase").forEach(button => {
        button.addEventListener("click", () => {
            changeCartQuantity(button.dataset.id, 1);
        });
    });

    document.querySelectorAll(".quantity-decrease").forEach(button => {
        button.addEventListener("click", () => {
            changeCartQuantity(button.dataset.id, -1);
        });
    });

    document.querySelectorAll(".remove-cart-item").forEach(button => {
        button.addEventListener("click", () => {
            removeCartProduct(button.dataset.id);
        });
    });
}

async function changeCartQuantity(itemId, change) {
    const quantityElement = document.querySelector(
        `.cart-item[data-item-id="${itemId}"] .cart-quantity span`
    );

    const currentQuantity = Number(quantityElement.textContent);
    const newQuantity = currentQuantity + change;

    if (newQuantity < 1) return;

    try {
        await updateCartItem(itemId, newQuantity);
        await loadCartPage();
    } catch (error) {
        showCartMessage(error.message);
    }
}


async function removeCartProduct(itemId) {
    if (document.getElementById("removeCartModal")) return;

    const modal = document.createElement("div");
    modal.id = "removeCartModal";
    modal.className = "login-modal-overlay";

    modal.innerHTML = `
        <div class="login-modal" role="dialog"
             aria-modal="true"
             aria-labelledby="removeModalTitle">

            <span class="login-modal-brand">आर्यक्षम</span>

            <span class="login-modal-eyebrow">
                YOUR SELECTION
            </span>

            <h2 id="removeModalTitle">
                Remove this piece<span>?</span>
            </h2>

            <p>
                Are you sure you want to remove this piece
                from your shopping bag?
            </p>

            <div class="login-modal-actions">
                <button type="button" id="cancelRemoveModal">
                    KEEP IT
                </button>

                <button type="button" id="confirmRemoveModal">
                    REMOVE
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("cancelRemoveModal")
        .addEventListener("click", () => {
            modal.remove();
        });

    document.getElementById("confirmRemoveModal")
        .addEventListener("click", async () => {
            const removeButton = document.getElementById("confirmRemoveModal");

            removeButton.disabled = true;
            removeButton.textContent = "REMOVING...";

            try {
                await removeCartItem(itemId);
                modal.remove();
                await loadCartPage();
            } catch (error) {
                modal.remove();
                showCartMessage(error.message);
            }
        });

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            modal.remove();
        }
    });
}


function showCartMessage(message) {
    document.getElementById("cartMessage").textContent = message;
}
