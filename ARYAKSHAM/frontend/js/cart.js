
const CART_API_URL = "http://127.0.0.1:8000/api/cart";

// Make authenticated cart API requests
async function cartRequest(endpoint, options = {}) {
    const token = localStorage.getItem("authToken");

    if (!token) {
        throw new Error("Please log in to continue.");
    }

    const response = await fetch(`${CART_API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Token ${token}`,
            ...options.headers
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail ||
            data.message ||
            data.error ||
            "Unable to process cart request."
        );
    }

    return data;
}

// Fetch the logged-in user's cart
async function getCart() {
    return await cartRequest("/");
}

// Add a product to cart
async function addToCart(productId, quantity = 1) {
    return await cartRequest("/add/", {
        method: "POST",
        body: JSON.stringify({
            product_id: productId,
            quantity: quantity
        })
    });
}

// Update cart item quantity
async function updateCartItem(itemId, quantity) {
    return await cartRequest(`/update/${itemId}/`, {
        method: "PATCH",
        body: JSON.stringify({
            quantity: quantity
        })
    });
}

// Remove an item from cart
async function removeCartItem(itemId) {
    return await cartRequest(`/remove/${itemId}/`, {
        method: "DELETE"
    });
}


// Extract cart items from different possible API response structures
function extractCartItems(cartData) {
    if (Array.isArray(cartData)) {
        return cartData;
    }

    const possibleItems = [
        cartData?.items,
        cartData?.cart_items,
        cartData?.cartItems,
        cartData?.results,
        cartData?.cart?.items,
        cartData?.cart?.cart_items,
        cartData?.data?.items,
        cartData?.data?.cart_items
    ];

    return possibleItems.find(Array.isArray) || [];
}

// Update cart count displayed in the header
async function updateCartCount() {
    const cartCounters = document.querySelectorAll("#cartCount");

    if (!cartCounters.length) {
        return;
    }

    if (!localStorage.getItem("authToken")) {
        cartCounters.forEach(counter => {
            counter.textContent = "0";
        });
        return;
    }

    try {
        const cartData = await getCart();
        const items = extractCartItems(cartData);

        const totalQuantity = items.reduce((total, item) => {
            return total + Number(item.quantity || 0);
        }, 0);

        cartCounters.forEach(counter => {
            counter.textContent = totalQuantity;
        });

    } catch (error) {
        console.error("Cart count error:", error);
    }
}


document.addEventListener("DOMContentLoaded", updateCartCount);
