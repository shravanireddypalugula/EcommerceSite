// =====================================================================
// ShopNest - script.js
// This file adds the "real website" behaviour:
//   1. Category, deals and search filters on the home page
//   2. Price filter checkboxes
//   3. Shopping cart (items remembered with localStorage) + cart page
//   4. Sign in / create account / sign out (a practice demo only)
//   5. Contact form
// localStorage = a small storage box in the browser that keeps data
// even after you refresh or close the page.
// =====================================================================

// ---------- Small pop-up message at the bottom of the screen ----------
function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2200);
}

// ---------- Safe helpers for localStorage ----------
function getSaved(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : value;
    } catch (e) {
        return fallback;
    }
}

function save(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        // storage not available - ignore
    }
}

function removeSaved(key) {
    try {
        localStorage.removeItem(key);
    } catch (e) {}
}

// =====================================================================
// CART HELPERS
// The cart is saved as a list of items, for example:
// [ { id: "smartphone-x12", name: "...", price: 299.99, image: "images/...", emoji: "📱", qty: 2 } ]
// localStorage can only store text, so JSON.stringify turns the list into text
// and JSON.parse turns it back into a list.
// =====================================================================
function getCart() {
    try {
        return JSON.parse(getSaved("shopnestCartItems", "[]"));
    } catch (e) {
        return [];
    }
}

function saveCart(cart) {
    save("shopnestCartItems", JSON.stringify(cart));
}

function cartItemCount() {
    let count = 0;
    getCart().forEach((item) => (count = count + item.qty));
    return count;
}

function addToCart(product) {
    const cart = getCart();
    const existing = cart.find((item) => item.id === product.dataset.id);
    if (existing) {
        existing.qty = existing.qty + 1;          // already in cart - add one more
    } else {
        cart.push({
            id: product.dataset.id,
            name: product.querySelector("h3").textContent,
            price: Number(product.dataset.price),
            image: product.dataset.image,
            emoji: product.dataset.emoji,
            qty: 1
        });
    }
    saveCart(cart);
    updateHeader();
}

function money(amount) {
    return "$" + amount.toFixed(2);
}

// =====================================================================
// HEADER: greeting and cart count (runs on every page)
// =====================================================================
function updateHeader() {
    const user = getSaved("shopnestUser", "");
    const greeting = document.getElementById("greeting");
    if (greeting) {
        greeting.textContent = user ? "Hello, " + user : "Hello, Sign in";
    }

    const cartCount = document.getElementById("cart-count");
    if (cartCount) {
        cartCount.textContent = cartItemCount();
    }
}

// =====================================================================
// HOME PAGE: filters
// =====================================================================
const products = document.querySelectorAll(".product");

if (products.length > 0) {
    // Read the part of the address after "?", e.g. index.html?category=mobiles
    const params = new URLSearchParams(window.location.search);
    const category = params.get("category") || "";
    const tag = params.get("tag") || "";
    const search = (params.get("search") || "").trim().toLowerCase();

    const tagNames = {
        deals: "Today's Deals",
        bestseller: "Best Sellers",
        new: "New Releases"
    };

    // ----- Page title -----
    let title = "All Products";
    if (category) {
        const link = document.querySelector('[data-category-link="' + category + '"]');
        title = link ? link.textContent.trim() : category;
    }
    if (tag && tagNames[tag]) {
        title = tagNames[tag];
    }
    if (search) {
        title = 'Results for "' + params.get("search") + '"' + (category ? " in " + title : "");
    }
    document.getElementById("section-title").textContent = title;

    // Hide the sale banner when the user is browsing a filtered list
    if (category || tag || search) {
        document.getElementById("banner").style.display = "none";
    }

    // ----- Highlight the active link -----
    document.querySelectorAll("[data-category-link]").forEach(function (link) {
        if (link.dataset.categoryLink === category && !tag && !search) {
            link.classList.add("active");
        }
    });
    document.querySelectorAll("[data-tag-link]").forEach(function (link) {
        if (link.dataset.tagLink === tag) link.classList.add("active");
    });
    if (category || tag || search) {
        const allLink = document.querySelector('.navbar a[href="index.html"]');
        if (allLink) allLink.classList.remove("active");
    }

    // Keep the search box filled in with what the user searched
    const searchInput = document.querySelector('.search-bar input[name="search"]');
    const searchSelect = document.querySelector('.search-bar select[name="category"]');
    if (searchInput) searchInput.value = params.get("search") || "";
    if (searchSelect) searchSelect.value = category;

    // ----- Show or hide each product -----
    function applyFilters() {
        // Which price boxes are ticked?
        const ranges = [];
        document.querySelectorAll(".price-filter:checked").forEach(function (box) {
            ranges.push({ min: Number(box.dataset.min), max: Number(box.dataset.max) });
        });

        let visible = 0;
        products.forEach(function (product) {
            const price = Number(product.dataset.price);
            const name = product.querySelector("h3").textContent.toLowerCase();
            const description = product.querySelector(".description").textContent.toLowerCase();

            let show = true;
            if (category && product.dataset.category !== category) show = false;
            if (tag && !product.dataset.tags.split(" ").includes(tag)) show = false;
            if (search && !name.includes(search) && !description.includes(search)) show = false;

            if (ranges.length > 0) {
                let inRange = false;
                ranges.forEach(function (r) {
                    if (price >= r.min && price < r.max) inRange = true;
                });
                if (!inRange) show = false;
            }

            product.style.display = show ? "flex" : "none";
            if (show) visible++;
        });

        document.getElementById("result-count").textContent =
            visible + (visible === 1 ? " product" : " products");
        document.getElementById("no-results").style.display = visible === 0 ? "block" : "none";
    }

    document.querySelectorAll(".price-filter").forEach(function (box) {
        box.addEventListener("change", applyFilters);
    });

    applyFilters();

    // ----- Add to Cart and Buy Now buttons -----
    document.querySelectorAll(".add-to-cart").forEach(function (button) {
        button.addEventListener("click", function () {
            const product = button.closest(".product");
            addToCart(product);
            showToast("✅ Added to cart: " + product.querySelector("h3").textContent);
        });
    });

    // Buy Now = add to cart and go straight to the cart page
    document.querySelectorAll(".buy-now").forEach(function (button) {
        button.addEventListener("click", function () {
            addToCart(button.closest(".product"));
            window.location.href = "cart.html";
        });
    });
}

// =====================================================================
// LOGIN PAGE (practice only - nothing is sent anywhere, and passwords are not saved)
// =====================================================================
const loginBox = document.getElementById("login-box");

if (loginBox) {
    const registerBox = document.getElementById("register-box");
    const accountBox = document.getElementById("account-box");

    function showBox(box) {
        [loginBox, registerBox, accountBox].forEach((b) => b.classList.add("hidden"));
        box.classList.remove("hidden");
    }

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    function showAccount() {
        document.getElementById("account-welcome").textContent =
            "Welcome back, " + getSaved("shopnestUser", "") + "! 👋";
        showBox(accountBox);
    }

    // Already signed in? Show the account page instead of the form
    if (getSaved("shopnestUser", "")) showAccount();

    document.getElementById("show-register").addEventListener("click", () => showBox(registerBox));
    document.getElementById("show-login").addEventListener("click", function (e) {
        e.preventDefault();
        showBox(loginBox);
    });

    // Sign in
    document.getElementById("login-form").addEventListener("submit", function (event) {
        event.preventDefault();   // stop the page from reloading
        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;
        const error = document.getElementById("login-error");

        if (!isValidEmail(email)) {
            error.textContent = "Please enter a valid email address.";
        } else if (password.length < 6) {
            error.textContent = "Password must be at least 6 characters.";
        } else {
            error.textContent = "";
            const name = email.split("@")[0];   // use the part before @ as the name
            save("shopnestUser", name.charAt(0).toUpperCase() + name.slice(1));
            showToast("✅ Signed in successfully");
            setTimeout(() => (window.location.href = "index.html"), 1000);
        }
    });

    // Create account
    document.getElementById("register-form").addEventListener("submit", function (event) {
        event.preventDefault();
        const name = document.getElementById("reg-name").value.trim();
        const email = document.getElementById("reg-email").value.trim();
        const password = document.getElementById("reg-password").value;
        const error = document.getElementById("register-error");

        if (name === "") {
            error.textContent = "Please enter your name.";
        } else if (!isValidEmail(email)) {
            error.textContent = "Please enter a valid email address.";
        } else if (password.length < 6) {
            error.textContent = "Password must be at least 6 characters.";
        } else {
            error.textContent = "";
            save("shopnestUser", name.split(" ")[0]);
            showToast("🎉 Account created");
            setTimeout(() => (window.location.href = "index.html"), 1000);
        }
    });

    // Sign out
    document.getElementById("sign-out").addEventListener("click", function () {
        removeSaved("shopnestUser");
        updateHeader();
        showToast("👋 You have signed out");
        showBox(loginBox);
    });
}

// =====================================================================
// CONTACT PAGE
// =====================================================================
const contactForm = document.getElementById("contact-form");

if (contactForm) {
    contactForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const name = document.getElementById("c-name").value.trim();
        const email = document.getElementById("c-email").value.trim();
        const message = document.getElementById("c-message").value.trim();
        const error = document.getElementById("contact-error");

        if (name === "" || email === "" || message === "") {
            error.textContent = "Please fill in your name, email and message.";
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            error.textContent = "Please enter a valid email address.";
            return;
        }

        error.textContent = "";
        contactForm.classList.add("hidden");
        const success = document.getElementById("contact-success");
        success.textContent = "✅ Thank you, " + name + "! We received your message and will reply to " +
            email + " within 24 hours.";
        success.classList.remove("hidden");
    });
}

// =====================================================================
// CART PAGE
// =====================================================================
const cartItemsBox = document.getElementById("cart-items");

if (cartItemsBox) {
    function renderCart() {
        const cart = getCart();
        const summary = document.getElementById("cart-summary");
        const empty = document.getElementById("cart-empty");

        if (cart.length === 0) {
            cartItemsBox.innerHTML = "";
            summary.style.display = "none";
            empty.style.display = "block";
            document.getElementById("cart-subtitle").textContent = "";
            updateHeader();
            return;
        }

        summary.style.display = "block";
        empty.style.display = "none";

        // Build one row of HTML for every item in the cart
        let rows = "";
        let subtotal = 0;
        cart.forEach(function (item, index) {
            const itemTotal = item.price * item.qty;
            subtotal = subtotal + itemTotal;
            rows +=
                '<div class="cart-item">' +
                '  <div class="product-image cart-image">' +
                '    <span class="emoji">' + item.emoji + '</span>' +
                '    <img src="' + item.image + '" alt="" onload="this.parentElement.classList.add(\'has-photo\')">' +
                '  </div>' +
                '  <div class="cart-item-details">' +
                '    <h3>' + item.name + '</h3>' +
                '    <p class="in-stock">In stock</p>' +
                '    <p>' + money(item.price) + ' each</p>' +
                '    <div class="qty">' +
                '      <button class="qty-btn" data-index="' + index + '" data-change="-1">−</button>' +
                '      <span>' + item.qty + '</span>' +
                '      <button class="qty-btn" data-index="' + index + '" data-change="1">+</button>' +
                '      <button class="remove-btn" data-index="' + index + '">Remove</button>' +
                '    </div>' +
                '  </div>' +
                '  <div class="cart-item-price">' + money(itemTotal) + '</div>' +
                '</div>';
        });
        cartItemsBox.innerHTML = rows;

        const tax = subtotal * 0.08;
        document.getElementById("summary-count").textContent = cartItemCount();
        document.getElementById("summary-subtotal").textContent = money(subtotal);
        document.getElementById("summary-tax").textContent = money(tax);
        document.getElementById("summary-total").textContent = money(subtotal + tax);
        document.getElementById("cart-subtitle").textContent =
            cartItemCount() + " item(s) in your cart";
        updateHeader();
    }

    // One click listener for all the + / − / Remove buttons
    cartItemsBox.addEventListener("click", function (event) {
        const button = event.target;
        const cart = getCart();
        const index = Number(button.dataset.index);

        if (button.classList.contains("qty-btn")) {
            cart[index].qty = cart[index].qty + Number(button.dataset.change);
            if (cart[index].qty <= 0) cart.splice(index, 1);   // 0 = remove it
            saveCart(cart);
            renderCart();
        } else if (button.classList.contains("remove-btn")) {
            showToast("🗑️ Removed: " + cart[index].name);
            cart.splice(index, 1);
            saveCart(cart);
            renderCart();
        }
    });

    document.getElementById("checkout").addEventListener("click", function () {
        if (!getSaved("shopnestUser", "")) {
            showToast("🔒 Please sign in to checkout");
            setTimeout(() => (window.location.href = "login.html"), 1200);
            return;
        }
        const total = document.getElementById("summary-total").textContent;
        const orderNumber = Math.floor(100000 + Math.random() * 900000);
        saveCart([]);                     // empty the cart after ordering
        renderCart();
        document.getElementById("cart-empty").style.display = "none";
        const success = document.getElementById("order-success");
        success.innerHTML = "🎉 <strong>Order placed, thank you " + getSaved("shopnestUser", "") +
            "!</strong><br>Order #" + orderNumber + " · Total " + total +
            "<br>Estimated delivery: 3–5 business days.<br><br>" +
            '<a href="index.html" class="btn">Continue shopping</a>';
        success.classList.remove("hidden");
    });

    renderCart();
}

// Run on every page
updateHeader();
