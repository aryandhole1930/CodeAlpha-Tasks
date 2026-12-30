

let allProducts = [];
let allCategories = [];
let selectedCategory = "all";

/* ---------- HELPERS ---------- */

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
    }).format(Number(price));
}

function getCategoryIcon(categoryName) {
    const icons = {
        electronics: "🎧",
        fashion: "👕",
        "home & kitchen": "🏠",
        books: "📚",
        sports: "⚽"
    };

    return icons[String(categoryName).toLowerCase()] || "🛍️";
}

function getCategoryName(product) {
    return product.category_name ||
        allCategories.find(category => category.id === product.category)?.name ||
        "General";
}

function getProductImage(product) {
    if (!product.image) {
        return '<div class="product-image-placeholder">🛍️</div>';
    }

    return `
        <img src="${escapeHTML(product.image)}"
             alt="${escapeHTML(product.name)}"
             loading="lazy">
    `;
}

/* ---------- PRODUCT CARD ---------- */

function createProductCard(product) {
    return `
        <article class="product-card">

            <a href="product-details.html?id=${encodeURIComponent(product.id)}"
               class="product-card-link">

                <div class="product-image">
                    ${getProductImage(product)}
                </div>

                <div class="product-info">

                    <span class="product-category">
                        ${escapeHTML(getCategoryName(product))}
                    </span>

                    <h3>${escapeHTML(product.name)}</h3>

                    <p class="product-description">
                        ${escapeHTML(product.description)}
                    </p>

                    <div class="product-card-bottom">
                        <strong>${formatPrice(product.price)}</strong>

                        <span class="stock-label">
                            ${product.stock > 0 ? "In Stock" : "Out of Stock"}
                        </span>
                    </div>

                </div>

            </a>

        </article>
    `;
}

/* ---------- FETCH CATEGORIES ---------- */

async function fetchCategories() {
    const response = await fetch(`${API_BASE_URL}/products/categories/`);

    if (!response.ok) {
        throw new Error("Unable to load categories.");
    }

    const categories = await response.json();

    return Array.isArray(categories) ? categories : categories.results || [];
}


async function loadCategories() {
    const categoryGrid = document.getElementById("categoryGrid");

    if (!categoryGrid) return;

    try {
        allCategories = await fetchCategories();
        const categoryProducts = await fetchProducts();

        if (!allCategories.length) {
            categoryGrid.innerHTML =
                '<p class="loading-message">No collections available.</p>';
            return;
        }

        categoryGrid.innerHTML = allCategories.map(category => {
            const representativeProduct = categoryProducts.find(product =>
                String(product.category) === String(category.id) &&
                product.image
            );

            const imageMarkup = representativeProduct
                ? `<img
                        class="category-card-image"
                        src="${escapeHTML(representativeProduct.image)}"
                        alt="${escapeHTML(category.name)} collection"
                        loading="lazy">`
                : "";

            return `
                <a href="pages/products.html?category=${encodeURIComponent(category.id)}"
                   class="category-card">

                    <div class="category-card-media">

                        ${imageMarkup}

                        <div class="category-card-overlay"></div>

                        <div class="category-card-content">

                            <span class="category-card-eyebrow">
                                THE COLLECTION
                            </span>

                            <h3>${escapeHTML(category.name)}</h3>

                            <span class="category-card-link">
                                EXPLORE COLLECTION
                                <span>↗</span>
                            </span>

                        </div>

                    </div>

                </a>
            `;
        }).join("");

    } catch (error) {
        console.error("Category loading error:", error);

        categoryGrid.innerHTML =
            '<p class="loading-message">Unable to load collections.</p>';
    }
}


/* ---------- FETCH PRODUCTS ---------- */

async function fetchProducts() {
    const response = await fetch(`${API_BASE_URL}/products/`);

    if (!response.ok) {
        throw new Error("Unable to load products.");
    }

    const products = await response.json();

    return Array.isArray(products) ? products : products.results || [];
}

/* ---------- HOMEPAGE FEATURED PRODUCTS ---------- */

async function loadFeaturedProducts() {
    const productGrid = document.getElementById("productGrid");

    if (!productGrid || document.querySelector(".products-page")) return;

    try {
        allProducts = await fetchProducts();

        if (!allProducts.length) {
            productGrid.innerHTML =
                '<p class="loading-message">No products available yet.</p>';
            return;
        }

        productGrid.innerHTML = allProducts
            .slice(0, 4)
            .map(createProductCard)
            .join("");

    } catch (error) {
        console.error("Product loading error:", error);

        productGrid.innerHTML =
            '<p class="loading-message">Unable to load products. Please try again.</p>';
    }
}

/* ---------- PRODUCT BROWSING PAGE ---------- */

function renderCategoryFilters() {
    // Always read the selected category from the URL
    const currentCategory = new URLSearchParams(
        window.location.search
    ).get("category");

    selectedCategory = currentCategory || "all";

    // Sidebar is no longer present, so stop here
    const categoryFilters = document.getElementById("categoryFilters");
    if (!categoryFilters) return;

    categoryFilters.innerHTML = `
        <label class="category-filter">
            <input type="radio" name="categoryFilter" value="all"
                ${selectedCategory === "all" ? "checked" : ""}>
            All Products
        </label>
        ${allCategories.map(category => `
            <label class="category-filter">
                <input type="radio" name="categoryFilter" value="${category.id}"
                    ${String(selectedCategory) === String(category.id) ? "checked" : ""}>
                ${escapeHTML(category.name)}
            </label>
        `).join("")}`;

    categoryFilters.addEventListener("change", event => {
        if (event.target.name !== "categoryFilter") return;

        selectedCategory = event.target.value;

        const url = new URL(window.location.href);

        if (selectedCategory === "all") {
            url.searchParams.delete("category");
        } else {
            url.searchParams.set("category", selectedCategory);
        }

        history.replaceState({}, "", url);
        renderProducts();
    });
}
function renderProducts() {
    const productGrid = document.getElementById("productGrid");
    const resultCount = document.getElementById("productResultCount");

    if (!productGrid) return;

    const searchInput = document.getElementById("searchInput");

    const query = (searchInput?.value || "").trim().toLowerCase();

    let filteredProducts = [...allProducts];

    if (selectedCategory !== "all") {
        filteredProducts = filteredProducts.filter(product =>
            String(product.category) === String(selectedCategory)
        );
    }

    if (query) {
        filteredProducts = filteredProducts.filter(product =>
            product.name.toLowerCase().includes(query) ||
            product.description.toLowerCase().includes(query) ||
            getCategoryName(product).toLowerCase().includes(query)
        );
    }

    const sortValue = document.getElementById("sortProducts")?.value;

    if (sortValue === "price-low") {
        filteredProducts.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortValue === "price-high") {
        filteredProducts.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortValue === "name") {
        filteredProducts.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (resultCount) {
        resultCount.textContent =
            `${filteredProducts.length} product(s) found`;
    }

    if (!filteredProducts.length) {
        productGrid.innerHTML =
            '<p class="loading-message">No matching products found.</p>';
        return;
    }

    productGrid.innerHTML = filteredProducts
        .map(createProductCard)
        .join("");
}

async function loadProductsPage() {
    const productGrid = document.getElementById("productGrid");

    if (!productGrid || !document.querySelector(".products-page")) return;

    try {
       allCategories = await fetchCategories();
        allProducts = await fetchProducts();

        const searchInput = document.getElementById("searchInput");

        // Restore the search term only when the page initially loads
        const initialSearch = new URLSearchParams(
            window.location.search
        ).get("search") || "";

        if (searchInput) {
            searchInput.value = initialSearch;
        }

        renderCategoryFilters();
        renderProducts();

        searchInput?.addEventListener("input", renderProducts);

        document.getElementById("sortProducts")
            ?.addEventListener("change", renderProducts);

    } catch (error) {
        console.error("Products page loading error:", error);

        productGrid.innerHTML =
            '<p class="loading-message">Unable to load products. Please try again.</p>';
    }
}

function updateActiveCategoryNav() {
    const currentCategory = new URLSearchParams(
        window.location.search
    ).get("category");

    document.querySelectorAll(".category-links a").forEach(link => {
        const linkCategory = new URL(
            link.href,
            window.location.href
        ).searchParams.get("category");

        link.classList.toggle(
            "active",
            (currentCategory || null) === (linkCategory || null)
        );
    });
}

/* ---------- INITIALIZE ---------- */

document.addEventListener("DOMContentLoaded", () => {
    updateActiveCategoryNav();
    loadCategories();
    loadFeaturedProducts();
    loadProductsPage();
});