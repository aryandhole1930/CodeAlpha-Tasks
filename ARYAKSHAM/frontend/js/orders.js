
const ORDERS_API_URL = "http://127.0.0.1:8000/api/orders/";

document.addEventListener("DOMContentLoaded", loadOrders);

function escapeOrderHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function formatOrderDate(dateString) {
    if (!dateString) return "Date unavailable";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function getStatusClass(status) {
    const normalizedStatus = String(status || "pending").toLowerCase();

    if (normalizedStatus === "delivered") return "delivered";
    if (normalizedStatus === "cancelled") return "cancelled";
    if (normalizedStatus === "shipped") return "shipped";
    if (normalizedStatus === "processing") return "processing";

    return "pending";
}

function formatPaymentMethod(method) {
    const normalizedMethod = String(method || "").toLowerCase();

    if (normalizedMethod === "cod") return "Cash on Delivery";
    if (normalizedMethod === "online") return "Online Payment";

    return method || "Not available";
}

async function loadOrders() {
    const container = document.getElementById("ordersContainer");
    const message = document.getElementById("ordersMessage");
    const token = localStorage.getItem("authToken");

    if (!token) {
        container.innerHTML = `
            <div class="empty-orders">
                <div class="empty-orders-icon">👤</div>
                <h2>Login to view your orders</h2>
                <p>Your order history will be available after you sign in.</p>
                <a href="login.html" class="primary-btn">Login to Your Account</a>
            </div>
        `;
        return;
    }

    try {
       const response = await fetch(ORDERS_API_URL, {
    method: "GET",
    cache: "no-store",
    headers: {
        "Authorization": `Token ${token}`
    }
});

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || data.error || data.message ||
                "Unable to load your orders."
            );
        }

        renderOrders(data);

    } catch (error) {
        message.textContent = error.message;
        message.className = "orders-error";
        container.innerHTML = "";
        console.error("Orders loading error:", error);
    }
}

function renderOrders(orders) {
    const container = document.getElementById("ordersContainer");

    if (!Array.isArray(orders) || orders.length === 0) {
        container.innerHTML = `
            <div class="empty-orders">
                <div class="empty-orders-icon">🛍️</div>
                <h2>No orders yet</h2>
                <p>Looks like you haven't placed an order. Your purchases will appear here.</p>
                <a href="products.html" class="primary-btn">Explore Products</a>
            </div>
        `;
        return;
    }

  const sortedOrders = [...orders].sort((a, b) => {
    const aCancelled = String(a.status || "").toLowerCase() === "cancelled";
    const bCancelled = String(b.status || "").toLowerCase() === "cancelled";

    return Number(aCancelled) - Number(bCancelled);
});

container.innerHTML = `
    <div class="orders-list">
        ${sortedOrders.map(order => {
                const orderNumber = escapeOrderHTML(order.order_number);
                const orderDate = formatOrderDate(order.created_at);
                const items = Array.isArray(order.items) ? order.items : [];
                const status = String(order.status || "pending");
                const statusClass = getStatusClass(status);

                const itemsHTML = items.map(item => `
                    <div class="order-item">
                        <div class="order-item-product">
                            ${item.product_image ? `
                                <img
                                    src="http://127.0.0.1:8000${escapeOrderHTML(item.product_image)}"
                                    alt="${escapeOrderHTML(item.product_name || "Product")}"
                                    class="order-product-image"
                                    loading="lazy"
                                    onerror="this.style.display='none'"
                                >
                            ` : ""}

                            <div class="order-item-info">
                                <span class="order-product-name">
                                    ${escapeOrderHTML(item.product_name || "Product")}
                                </span>
                                <span>Quantity: ${Number(item.quantity) || 0}</span>
                            </div>
                        </div>

                        <strong class="order-item-subtotal">
                            ₹${Number(item.subtotal || 0).toFixed(2)}
                        </strong>
                    </div>
                `).join("");

                const itemCount = items.reduce(
                    (total, item) => total + (Number(item.quantity) || 0), 0
                );

                return `
                    <article class="order-card">

                        <div class="order-card-header">
                            <div class="order-card-identity">
                                <span class="order-card-label">ORDER ID</span>
                                <h2>${orderNumber}</h2>
                                <p>Placed on ${orderDate}</p>
                            </div>

                            <span class="order-status ${statusClass}">
                                ${escapeOrderHTML(status)}
                            </span>
                        </div>

                        <div class="order-card-summary">
                            <span>${itemCount} ${itemCount === 1 ? "item" : "items"}</span>
                            <span>Payment: ${escapeOrderHTML(formatPaymentMethod(order.payment_method))}</span>
                        </div>

                        <div class="order-card-items">
                            ${itemsHTML}
                        </div>

                        <div class="order-card-footer">
                            <div class="order-payment-info">
                                <span>Payment Status</span>
                                <strong>${escapeOrderHTML(order.payment_status || "Pending")}</strong>
                            </div>

                            <div class="order-total">
                                <span>Order Total</span>
                                <strong>₹${Number(order.total_amount || 0).toFixed(2)}</strong>
                            </div>
                        </div>

                        <div class="order-card-action">
                            <a
                                href="order-details.html?id=${encodeURIComponent(order.id)}"
                                class="order-details-link"
                            >
                                View Order Details <span>→</span>
                            </a>
                        </div>

                    </article>
                `;
            }).join("")}
        </div>
    `;
}
