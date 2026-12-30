
/* ---------- SEARCH FORM ---------- */

document.addEventListener("DOMContentLoaded", () => {
    const searchForm = document.getElementById("searchForm");
    const searchInput = document.getElementById("searchInput");

    if (!searchForm || !searchInput) return;

    searchForm.addEventListener("submit", event => {
        event.preventDefault();

        const searchQuery = searchInput.value.trim();

        if (!searchQuery) {
            searchInput.focus();
            return;
        }

        // Detect whether the user is already on the products page
        const isProductsPage = document.querySelector(".products-page-body");

        // Use the correct relative URL for each page
        const productsURL = isProductsPage
            ? `products.html?search=${encodeURIComponent(searchQuery)}`
            : `pages/products.html?search=${encodeURIComponent(searchQuery)}`;

        window.location.href = productsURL;
    });
});
