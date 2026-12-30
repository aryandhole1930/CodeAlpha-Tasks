
const ORDER_API_URL = "http://127.0.0.1:8000/api/orders/place/";
const PRODUCT_API_URL = "http://127.0.0.1:8000/api/products/";

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function formatPrice(price) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(price || 0));
}

function getCheckoutDetails() {
    const params = new URLSearchParams(window.location.search);

    return {
        buyNow: params.get("buy_now") === "true",
        productId: params.get("product_id"),
        quantity: Number(params.get("quantity"))
    };
}

document.addEventListener("DOMContentLoaded", () => {
    loadCheckoutSummary();

    const checkoutForm = document.getElementById("checkoutForm");

    if (checkoutForm) {
        checkoutForm.addEventListener("submit", placeOrder);
    }
});

async function loadCheckoutSummary() {
    const itemsContainer = document.getElementById("checkoutItems");
    const totalContainer = document.getElementById("checkoutTotal");
    const placeOrderButton = document.getElementById("placeOrderButton");

    try {
        if (!localStorage.getItem("authToken")) {
            throw new Error("Please log in before checkout.");
        }

        const checkout = getCheckoutDetails();

        // BUY NOW: Display only the selected product.
        if (checkout.buyNow) {
            if (
                !checkout.productId ||
                !/^\d+$/.test(checkout.productId) ||
                !Number.isInteger(checkout.quantity) ||
                checkout.quantity < 1
            ) {
                throw new Error("Invalid Buy Now checkout details.");
            }

            const response = await fetch(
                `${PRODUCT_API_URL}${checkout.productId}/`
            );

            if (!response.ok) {
                throw new Error("Unable to load the selected product.");
            }

            const product = await response.json();

            if (
                !product.is_available ||
                checkout.quantity > Number(product.stock)
            ) {
                throw new Error(
                    "This product is unavailable or has insufficient stock."
                );
            }

            const subtotal = Number(product.price) * checkout.quantity;

            itemsContainer.innerHTML = `
                <div class="checkout-item">
                    <div>
                        <h3>${escapeHTML(product.name)}</h3>
                        <p>Unit Price: ${formatPrice(product.price)}</p>
                        <p>Quantity: ${checkout.quantity}</p>
                    </div>
                    <strong>${formatPrice(subtotal)}</strong>
                </div>
            `;

            totalContainer.innerHTML = `
                <h3>Order Total: ${formatPrice(subtotal)}</h3>
            `;

            return;
        }

        // NORMAL CHECKOUT: Display all cart items.
        const cart = await getCart();
        const items = cart.items || [];

        if (items.length === 0) {
            itemsContainer.innerHTML = `
                <p>Your cart is empty.</p>
                <a href="../home.html">Continue Shopping</a>
            `;

            totalContainer.innerHTML = "";
            placeOrderButton.disabled = true;
            return;
        }

        itemsContainer.innerHTML = items.map(item => {
            const product = item.product || {};

            return `
                <div class="checkout-item">
                    <div>
                        <h3>${escapeHTML(product.name || "Product")}</h3>
                        <p>Unit Price: ${formatPrice(product.price)}</p>
                        <p>Quantity: ${Number(item.quantity)}</p>
                    </div>
                    <strong>${formatPrice(item.subtotal)}</strong>
                </div>
            `;
        }).join("");

        totalContainer.innerHTML = `
            <h3>Order Total: ${formatPrice(cart.total)}</h3>
        `;

    } catch (error) {
        itemsContainer.textContent = error.message;
        totalContainer.innerHTML = "";

        if (placeOrderButton) {
            placeOrderButton.disabled = true;
        }

        console.error("Checkout summary error:", error);
    }
}

async function placeOrder(event) {
    event.preventDefault();

    const form = document.getElementById("checkoutForm");
    const message = document.getElementById("checkoutMessage");
    const button = document.getElementById("placeOrderButton");

    if (!form.reportValidity()) return;

    const token = localStorage.getItem("authToken");

    if (!token) {
        message.textContent = "Please log in before placing an order.";
        return;
    }

    const fullName = document.getElementById("fullName").value.trim();
    const address = document.getElementById("address").value.trim();
    const city = document.getElementById("city").value.trim();
    const state = document.getElementById("state").value.trim();
    const postalCode = document.getElementById("postalCode").value.trim();
    const phone = document.getElementById("phone").value.trim();

    const selectedPayment = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (!selectedPayment) {
        message.textContent = "Please select a payment method.";
        return;
    }

    const orderData = {
        shipping_address: `${fullName}\n${address}`,
        city,
        state,
        postal_code: postalCode,
        phone,
        payment_method: selectedPayment.value
    };

    // Add Buy Now details only for individual product checkout.
    const checkout = getCheckoutDetails();

    if (checkout.buyNow) {
        if (
            !checkout.productId ||
            !/^\d+$/.test(checkout.productId) ||
            !Number.isInteger(checkout.quantity) ||
            checkout.quantity < 1
        ) {
            message.textContent = "Invalid Buy Now checkout details.";
            return;
        }

        orderData.buy_now = true;
        orderData.product_id = Number(checkout.productId);
        orderData.quantity = checkout.quantity;
    }

    button.disabled = true;
    button.textContent = "Placing Order...";
    message.textContent = "";

    try {
        const response = await fetch(ORDER_API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Token ${token}`
            },
            body: JSON.stringify(orderData)
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            const errorMessage =
                data.error ||
                data.detail ||
                (data.missing_fields
                    ? `Missing fields: ${data.missing_fields.join(", ")}`
                    : "Unable to place your order.");

            throw new Error(errorMessage);
        }

        const orderNumber =
            data.order?.order_number || data.order?.id;

        document.querySelector(".checkout-layout").innerHTML = `
            <div class="order-success">
                <h2>Order Placed Successfully!</h2>

                <p>Thank you for shopping with आर्याक्षम्.</p>

                ${orderNumber
                    ? `<p>Order Number: <strong>${escapeHTML(orderNumber)}</strong></p>`
                    : ""
                }

                <p>
                    Payment Method:
                    ${selectedPayment.value === "cod"
                        ? "Cash on Delivery"
                        : "Online Payment (Demo)"
                    }
                </p>

                <a href="orders.html" class="primary-btn">
                    View My Orders
                </a>

                <a href="../home.html">Continue Shopping</a>
            </div>
        `;

        updateCartCount();

    } catch (error) {
        message.textContent = error.message;
        console.error("Order placement error:", error);

        button.disabled = false;
        button.textContent = "Place Order";
    }
}
