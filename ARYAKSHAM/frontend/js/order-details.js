
const ORDER_DETAILS_API = "http://127.0.0.1:8000/api/orders";

document.addEventListener("DOMContentLoaded", loadOrderDetails);

async function loadOrderDetails() {
    const message = document.getElementById("orderDetailsMessage");
    const container = document.getElementById("orderDetailsContainer");
    const token = localStorage.getItem("authToken");

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("id");

    if (!orderId || !/^\d+$/.test(orderId)) {
        message.textContent = "Invalid order ID.";
        return;
    }

    try {
       const response = await fetch(`${ORDER_DETAILS_API}/${orderId}/`, {
    method: "GET",
    cache: "no-store",
    headers: {
        "Authorization": `Token ${token}`,
        "Content-Type": "application/json"
    }
});

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || data.message || "Unable to load order details."
            );
        }

        renderOrderDetails(data);
        message.style.display = "none";

    } catch (error) {
        console.error("Order details error:", error);
        message.textContent = error.message;
        message.style.display = "block";
    }
}

function renderOrderDetails(order) {
    const container = document.getElementById("orderDetailsContainer");

    const items = Array.isArray(order.items) ? order.items : [];

    const itemsHTML = items.map(item => `
        <div class="order-detail-item">

            <div class="order-detail-product">

                <img
                    src="${item.product_image
                        ? `http://127.0.0.1:8000${item.product_image}`
                        : ''}"
                    alt="${escapeOrderDetailHTML(item.product_name)}"
                    class="order-detail-image"
                    onerror="this.style.display='none'"
                >

                <div class="order-detail-product-info">
                    <h3>${escapeOrderDetailHTML(item.product_name)}</h3>
                    <p>Quantity: ${Number(item.quantity)}</p>
                    <p>Price: ₹${Number(item.price).toFixed(2)}</p>
                </div>

            </div>

            <strong>
                ₹${Number(item.subtotal).toFixed(2)}
            </strong>

        </div>
    `).join("");

    const shippingAddress = [
        order.shipping_address,
        order.city,
        order.state,
        order.postal_code
    ].filter(Boolean).join(", ");

    const paymentMethod = String(order.payment_method || "").toLowerCase() === "cod"
        ? "Cash on Delivery"
        : "Online Payment";

    const normalizedStatus = String(order.status || "pending").toLowerCase();

    const canCancel = ["pending", "confirmed"].includes(normalizedStatus);

    container.innerHTML = `
        <div class="order-details-layout">

            <section class="order-details-card">

                <div class="order-details-top">

                    <div>
                        <span class="order-detail-label">
                            ORDER NUMBER
                        </span>

                        <h2>
                            ${escapeOrderDetailHTML(order.order_number)}
                        </h2>
                    </div>

                    <span class="order-status ${escapeOrderDetailHTML(normalizedStatus)}">
                        ${escapeOrderDetailHTML(order.status)}
                    </span>

                </div>

                <div class="order-detail-meta">

                    <div>
                        <span>Order Date</span>
                        <strong>${formatOrderDate(order.created_at)}</strong>
                    </div>

                    <div>
                        <span>Payment Method</span>
                        <strong>${paymentMethod}</strong>
                    </div>

                    <div>
                        <span>Payment Status</span>
                        <strong>${escapeOrderDetailHTML(order.payment_status)}</strong>
                    </div>

                </div>

                <h3 class="order-detail-section-title">
                    Ordered Items
                </h3>

                <div class="order-detail-items">
                    ${itemsHTML}
                </div>

                <div class="order-detail-total">
                    <span>Order Total</span>

                    <strong>
                        ₹${Number(order.total_amount).toFixed(2)}
                    </strong>
                </div>

                ${canCancel ? `
                    <div class="order-detail-actions">

                        <button
                            type="button"
                            class="cancel-order-button"
                            id="cancelOrderButton"
                        >
                            CANCEL ORDER
                        </button>

                    </div>
                ` : ""}

            </section>

            <aside class="order-details-card shipping-card">

                <h3 class="order-detail-section-title">
                    Delivery Information
                </h3>

                <div class="shipping-detail">
                    <span>Shipping Address</span>
                    <p>
                        ${escapeOrderDetailHTML(shippingAddress).replace(/, /g, "<br>")}
                    </p>
                </div>

                <div class="shipping-detail">
                    <span>Contact Number</span>
                    <p>${escapeOrderDetailHTML(order.phone)}</p>
                </div>

                <div class="shipping-detail">
                    <span>Last Updated</span>
                    <p>${formatOrderDate(order.updated_at)}</p>
                </div>

            </aside>

        </div>
    `;

    const cancelButton = document.getElementById("cancelOrderButton");

    if (cancelButton) {
        cancelButton.addEventListener("click", () => {
            showCancelOrderModal(order.id);
        });
    }
}

/* =========================================
   CANCEL ORDER CONFIRMATION MODAL
========================================= */

function showCancelOrderModal(orderId) {
    if (document.getElementById("cancelOrderModal")) return;

    const modal = document.createElement("div");

    modal.id = "cancelOrderModal";
    modal.className = "cancel-order-modal-overlay";

    modal.innerHTML = `
        <div
            class="cancel-order-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancelModalTitle"
        >

            <span class="cancel-modal-brand">
                आर्यक्षम
            </span>

            <span class="cancel-modal-eyebrow">
                ORDER MANAGEMENT
            </span>

            <h2 id="cancelModalTitle">
                Cancel this order<span>?</span>
            </h2>

            <p>
                Are you sure you want to cancel this order?
                Once cancelled, the ordered quantities will
                be returned to available stock.
            </p>

            <div class="cancel-modal-actions">

                <button
                    type="button"
                    id="keepOrderButton"
                >
                    KEEP ORDER
                </button>

                <button
                    type="button"
                    id="confirmCancelOrderButton"
                >
                    CONFIRM CANCELLATION
                </button>

            </div>

        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("keepOrderButton")
        .addEventListener("click", () => {
            modal.remove();
        });

    document.getElementById("confirmCancelOrderButton")
        .addEventListener("click", () => {
            cancelOrder(orderId, modal);
        });

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            modal.remove();
        }
    });
}

/* =========================================
   CANCEL ORDER API
========================================= */

async function cancelOrder(orderId, modal) {
    const token = localStorage.getItem("authToken");

    const button = document.getElementById("confirmCancelOrderButton");

    button.disabled = true;
    button.textContent = "CANCELLING...";

    try {
        const response = await fetch(
            `${ORDER_DETAILS_API}/${orderId}/cancel/`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Token ${token}`,
                    "Content-Type": "application/json"
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail ||
                data.message ||
                data.error ||
                "Unable to cancel this order."
            );
        }

        // Redirect to My Orders after successful cancellation
        window.location.href = "orders.html";

    } catch (error) {
        console.error("Order cancellation error:", error);

        button.disabled = false;
        button.textContent = "CONFIRM CANCELLATION";

        const existingError = modal.querySelector(".cancel-modal-error");

        if (existingError) {
            existingError.textContent = error.message;
        } else {
            const errorMessage = document.createElement("p");
            errorMessage.className = "cancel-modal-error";
            errorMessage.textContent = error.message;

            modal.querySelector(".cancel-order-modal")
                .appendChild(errorMessage);
        }
    }
}


/* =========================================
   DATE FORMATTING
========================================= */

function formatOrderDate(dateString) {
    if (!dateString) return "Not available";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return "Not available";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

/* =========================================
   HTML ESCAPING
========================================= */

function escapeOrderDetailHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}
