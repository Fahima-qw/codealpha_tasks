// =====================================
// VELORA - MAIN JAVASCRIPT
// =====================================


// PASSWORD VISIBILITY

const togglePassword = document.getElementById("togglePassword");
const password = document.getElementById("password");

if (togglePassword && password) {
    togglePassword.addEventListener("click", function () {
        password.type = password.type === "password" ? "text" : "password";
        togglePassword.textContent =
            password.type === "password" ? "Show" : "Hide";
    });
}

// =====================================
// USER REGISTRATION
// =====================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const username = document.getElementById("username").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("registerMessage");
        const submitButton = registerForm.querySelector(".create-btn");

        message.textContent = "";

        submitButton.disabled = true;
        submitButton.textContent = "Creating Account...";

        try {
            const response = await fetch(
                "http://localhost:5000/api/auth/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username,
                        email,
                        password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                message.textContent = data.message || "Registration failed.";
                return;
            }

            message.textContent = "Account created successfully! Redirecting to login...";

            registerForm.reset();

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1500);

        } catch (error) {
            console.error("Registration error:", error);
            message.textContent = "Unable to connect to the server. Please try again.";
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Create Account";
        }
    });
}

// =====================================
// USER LOGIN
// =====================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("loginMessage");
        const submitButton = loginForm.querySelector(".create-btn");

        message.textContent = "";
        submitButton.disabled = true;
        submitButton.textContent = "Signing In...";

        try {
            const response = await fetch(
                "http://localhost:5000/api/auth/login",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ email, password })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                message.textContent = data.message || "Login failed.";
                return;
            }

            localStorage.setItem("veloraToken", data.token);
            localStorage.setItem("veloraUser", JSON.stringify(data.user));

            window.location.href = "home.html";

        } catch (error) {
            console.error("Login error:", error);
            message.textContent = "Unable to connect to the server.";
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Sign In";
        }
    });
}


// =====================================
// PRODUCT DATABASE - LOADED FROM MONGODB
// =====================================

let products = [];

// =====================================
// STORAGE HELPER
// =====================================

function getStoredData(key) {
    try {
        return JSON.parse(localStorage.getItem(key)) || [];
    } catch (error) {
        console.error("Storage data error:", error);
        return [];
    }
}


// =====================================
// IMAGE PATH HELPER
// =====================================

function getImagePath(filename) {
    return "./assests/images/" + encodeURIComponent(filename);
}


// =====================================
// DISPLAY PRODUCTS ON HOME PAGE
// =====================================


const productSections = document.getElementById("productSections");

const categories = [
    "Clothing",
    "Bags",
    "Accessories",
    "Footwear"
];

async function loadProducts() {
    try {
        const response = await fetch("http://localhost:5000/api/products");

        if (!response.ok) {
            throw new Error("Failed to fetch products");
        }

        products = await response.json();
        if (typeof displayShopProducts === "function") {
            displayShopProducts();
        }

        if (productSections) {
            productSections.innerHTML = categories.map(category => {
                const categoryProducts = products
                    .map((product, index) => ({ ...product, index }))
                    .filter(product => product.category === category);

                return `
                    <section class="category-section">
                        <h2>${category}</h2>
                        <div class="product-list">
                            ${categoryProducts.map(product => `
                                <div class="product-card">
                                    <img
                                        src="${getImagePath(product.image)}"
                                        alt="${product.name}"
                                    >
                                    <h3>${product.name}</h3>
                                    <p class="description">${product.description}</p>
                                    <p class="price">₹${product.price}</p>
                                    <button onclick="viewProduct(${product.index})">
                                        View Details
                                    </button>
                                </div>
                            `).join("")}
                        </div>
                    </section>
                `;
            }).join("");
        }

    } catch (error) {
        console.error("Product loading error:", error);
        if (productSections) {
            productSections.textContent = "Unable to load products. Please try again.";
        }
    }
}

loadProducts();


// =====================================
// OPEN PRODUCT DETAILS
// =====================================

// =====================================
// OPEN PRODUCT DETAILS
// =====================================

function viewProduct(index) {
    if (!products[index]) {
        return;
    }

    window.location.href = "product.html?id=" + products[index]._id;
}


// =====================================
// PRODUCT DETAILS PAGE
// =====================================


const productDetails = document.getElementById("productDetails");

async function loadProductDetails() {
    if (!productDetails) return;

    const params = new URLSearchParams(window.location.search);
    const productId = params.get("id");

    if (!productId) {
        productDetails.innerHTML = `
            <div class="product-not-found">
                <h2>Product not found!</h2>
                <a href="home.html">Back to Shop</a>
            </div>
        `;
        return;
    }

    try {
        const response = await fetch("http://localhost:5000/api/products");

        if (!response.ok) {
            throw new Error("Unable to fetch products");
        }

        products = await response.json();

        const product = products.find(item => item._id === productId);

        if (!product) {
            productDetails.innerHTML = `
                <div class="product-not-found">
                    <h2>Product not found!</h2>
                    <a href="home.html">Back to Shop</a>
                </div>
            `;
            return;
        }

        productDetails.innerHTML = `
            <div class="product-gallery">
                <div class="main-product-image">
                    <img
                        src="${getImagePath(product.image)}"
                        alt="${product.name}"
                    >
                </div>
            </div>

            <div class="product-information">
                <p class="details-category">${product.category}</p>
                <h1>${product.name}</h1>
                <div class="details-rating">VELORA Collection</div>
                <hr>
                <p class="details-price">₹${product.price}</p>
                <p class="details-description">${product.description}</p>

                <div class="product-highlights">
                    <h3>Product Highlights</h3>
                    <ul>
                        <li>Elegant and stylish design</li>
                        <li>Selected for the VELORA collection</li>
                        <li>Perfect for your everyday wardrobe</li>
                    </ul>
                </div>
            </div>

            <div class="purchase-panel">
                <h2>₹${product.price}</h2>
                <p class="availability">In Stock</p>
                <p class="delivery-info">
                    Delivery options available at checkout.
                </p>
                <div class="quantity-selector">
    <span>Quantity</span>

    <div class="quantity-controls">
        <button type="button" onclick="changeProductQuantity(-1)">−</button>

        <input type="number" id="productQuantity" value="1" min="1" max="10" readonly>

        <button type="button" onclick="changeProductQuantity(1)">+</button>
    </div>
</div>

                <button
                    class="cart-btn"
                    onclick="addToCartById('${product._id}')">
                    Add to Cart
                </button>

                <button
                    class="wishlist-btn"
                    onclick="addToWishlistById('${product._id}')">
                    ♡ Add to Wishlist
                </button>

                <p class="secure-note">Secure shopping with VELORA</p>
            </div>

            <div class="details-bottom">
                <a href="home.html">← Continue Shopping</a>
            </div>
        `;

    } catch (error) {
        console.error("Product details error:", error);
        productDetails.textContent = "Unable to load product details.";
    }
}

loadProductDetails();




// =====================================
// PRODUCT QUANTITY
// =====================================

let selectedProductQuantity = 1;

function changeProductQuantity(change) {
    const quantityInput = document.getElementById("productQuantity");

    if (!quantityInput) return;

    let quantity = Number(quantityInput.value) + change;

    quantity = Math.max(1, Math.min(10, quantity));

    quantityInput.value = quantity;
    selectedProductQuantity = quantity;
}


// =====================================
// ADD TO CART
// =====================================

function addToCartById(productId) {

    const product = products.find(item => item._id === productId);

    if (!product) {
        alert("Product not found!");
        return;
    }

    const cart = getStoredData("veloraCart");

    for (let i = 0; i < selectedProductQuantity; i++) {
        cart.push({ ...product });
    }

    localStorage.setItem("veloraCart", JSON.stringify(cart));

    updateCartCount();

    alert(`${selectedProductQuantity} item(s) added to cart!`);

    selectedProductQuantity = 1;

    const quantityInput = document.getElementById("productQuantity");

    if (quantityInput) {
        quantityInput.value = 1;
    }
}


// =====================================
// ADD TO WISHLIST
// =====================================

function addToWishlistById(productId) {
    const product = products.find(item => item._id === productId);

    if (!product) {
        alert("Product not found!");
        return;
    }

    const wishlist = getStoredData("veloraWishlist");

    if (wishlist.some(item => item._id === productId)) {
        alert("Product already in your wishlist!");
        return;
    }

    wishlist.push(product);

    localStorage.setItem("veloraWishlist", JSON.stringify(wishlist));

    alert("Product added to wishlist!");
}


// =====================================
// DISPLAY CART FROM MONGODB
// =====================================

const cartItems = document.getElementById("cartItems");

async function loadCart() {
    if (!cartItems) return;

    const token = localStorage.getItem("veloraToken");

    if (!token) {
        cartItems.innerHTML = "<p>Please log in to view your cart.</p>";
        return;
    }

    try {
        const response = await fetch("http://localhost:5000/api/cart", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load cart.");
        }

        const items = data.items || [];

        if (items.length === 0) {
            cartItems.innerHTML = "<p>Your cart is empty.</p>";
        } else {
            cartItems.innerHTML = items.map(item => {
                const product = item.product;

                return `
                    <div class="shopping-item">
                        <img
                            src="${getImagePath(product.image)}"
                            alt="${product.name}"
                        >

                        <div class="shopping-item-info">
                            <h3>${product.name}</h3>
                            <p>₹${product.price}</p>
                            <p>Quantity: ${item.quantity}</p>

                            <button onclick="removeCartItem('${product._id}')">
                                Remove
                            </button>
                        </div>
                    </div>
                `;
            }).join("");
        }

        const total = items.reduce((sum, item) => {
            return sum + Number(item.product.price) * item.quantity;
        }, 0);

        document.getElementById("cartTotal").textContent = total;

        updateCartCount(items.reduce((sum, item) => sum + item.quantity, 0));

    } catch (error) {
        console.error("Cart loading error:", error);
        cartItems.innerHTML = "<p>Unable to load your cart.</p>";
    }
}

async function removeCartItem(productId) {
    const token = localStorage.getItem("veloraToken");

    try {
        const response = await fetch(
            `http://localhost:5000/api/cart/remove/${productId}`,
            {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (!response.ok) {
            throw new Error("Unable to remove product.");
        }

        loadCart();

    } catch (error) {
        console.error("Remove cart item error:", error);
        alert("Unable to remove product.");
    }
}

loadCart();

// =====================================
// DISPLAY WISHLIST
// =====================================

const wishlistItems = document.getElementById("wishlistItems");

if (wishlistItems) {

    let wishlist = getStoredData("veloraWishlist");

    function displayWishlist() {

        wishlistItems.innerHTML = "";

        if (wishlist.length === 0) {

            wishlistItems.innerHTML = "<p>Your wishlist is empty.</p>";

            return;
        }

        wishlist.forEach((product, index) => {

            wishlistItems.innerHTML += `
    <div class="shopping-item" >

        <img
            src="${getImagePath(product.image)}"
            alt="${product.name}"
        >

            <div class="shopping-item-info">

                <h3>${product.name}</h3>

                <p>₹${product.price}</p>

                <button onclick="removeWishlistItem(${index})">
                    Remove
                </button>

            </div>

        </div>
`;
        });
    }

    window.removeWishlistItem = function (index) {

        if (index < 0 || index >= wishlist.length) {
            return;
        }

        wishlist.splice(index, 1);

        localStorage.setItem(
            "veloraWishlist",
            JSON.stringify(wishlist)
        );

        displayWishlist();
    };

    displayWishlist();
}


// =====================================
// CHECKOUT NAVIGATION
// =====================================

function checkout() {
    window.location.href = "checkout.html";
}


// =====================================
// CHECKOUT PAGE
// =====================================

const checkoutForm = document.getElementById("checkoutForm");

if (checkoutForm) {

    const cart = getStoredData("veloraCart");

    const total = cart.reduce(
        (sum, product) => sum + Number(product.price || 0),
        0
    );

    const checkoutTotal = document.getElementById("checkoutTotal");

    if (checkoutTotal) {
        checkoutTotal.textContent = total;
    }

    checkoutForm.addEventListener("submit", function (event) {

        event.preventDefault();

        if (cart.length === 0) {

            alert("Your cart is empty!");
            window.location.href = "home.html";

            return;
        }

        const getValue = id => {
            const element = document.getElementById(id);
            return element ? element.value.trim() : "";
        };

        const order = {

            name: getValue("customerName"),
            email: getValue("customerEmail"),
            phone: getValue("customerPhone"),
            address: getValue("customerAddress"),
            city: getValue("customerCity"),
            pincode: getValue("customerPincode"),

            payment: "Cash on Delivery",

            products: cart,
            total: total,
            date: new Date().toLocaleString()

        };

        localStorage.setItem(
            "veloraOrder",
            JSON.stringify(order)
        );

        localStorage.removeItem("veloraCart");

        window.location.href = "order-success.html";

    });
}


// =====================================
// ORDER SUCCESS PAGE
// =====================================

const orderDetails = document.getElementById("orderDetails");

if (orderDetails) {

    const order = getStoredData("veloraOrder");

    if (!order || !order.products) {

        orderDetails.innerHTML = "<p>No recent order found.</p>";

    } else {

        orderDetails.innerHTML = `

    < h3 > Order Details</h3 >

            <p>
                <strong>Customer:</strong>
                ${order.name}
            </p>

            <p>
                <strong>Email:</strong>
                ${order.email}
            </p>

            <p>
                <strong>Phone:</strong>
                ${order.phone}
            </p>

            <p>
                <strong>Address:</strong>
                ${order.address}, ${order.city} - ${order.pincode}
            </p>

            <p>
                <strong>Payment:</strong>
                ${order.payment}
            </p>

            <p>
                <strong>Order Date:</strong>
                ${order.date}
            </p>

            <hr>

            <h3>Items Ordered</h3>

            ${order.products.map(product => `
                <p>
                    ${product.name} - ₹${product.price}
                </p>
            `).join("")}

            <h3>Total: ₹${order.total}</h3>

        `;
    }
}


// =====================================
// INITIAL CART COUNT
// =====================================

updateCartCount();

// =====================================
// USER PROFILE
// =====================================

const profileUsername = document.getElementById("profileUsername");
const profileEmail = document.getElementById("profileEmail");

if (profileUsername && profileEmail) {
    const userData = localStorage.getItem("veloraUser");

    if (!userData) {
        window.location.href = "login.html";
    } else {
        try {
            const user = JSON.parse(userData);

            console.log("VELORA logged-in user:", user);

            profileUsername.textContent = user.username || "User";
            profileEmail.textContent = user.email || "Not available";

        } catch (error) {
            console.error("Invalid user data:", error);
            window.location.href = "login.html";
        }
    }
}
// =====================================
// USER LOGOUT
// =====================================

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", function () {
        localStorage.removeItem("veloraToken");
        localStorage.removeItem("veloraUser");

        window.location.href = "login.html";
    });
}
async function updateCartCount() {
    const cartCount = document.getElementById("cartCount");

    if (!cartCount) return;

    const token = localStorage.getItem("veloraToken");

    if (!token) {
        cartCount.textContent = "0";
        return;
    }

    try {
        const response = await fetch("http://localhost:5000/api/cart", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error("Unable to fetch cart count");

        const data = await response.json();

        const count = (data.items || []).reduce(
            (total, item) => total + item.quantity,
            0
        );

        cartCount.textContent = count;

    } catch (error) {
        console.error("Cart count error:", error);
    }
}


/* =====================================
   VELORA - SHOP PAGE
===================================== */

const shopProductGrid = document.getElementById("shopProductGrid");

if (shopProductGrid) {

    const params = new URLSearchParams(window.location.search);
    let selectedCategory = params.get("category") || "All";

    const searchInput = document.getElementById("shopSearch");
    const productCount = document.getElementById("shopProductCount");
    const filterButtons = document.querySelectorAll(".shop-filter");
    filterButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.category === selectedCategory
        );
    });

    function displayShopProducts() {

        const searchTerm = searchInput.value.trim().toLowerCase();

        const filteredProducts = products
            .map((product, index) => ({ ...product, index }))
            .filter(product => {

                const matchesCategory =
                    selectedCategory === "All" ||
                    product.category === selectedCategory;

                const matchesSearch =
                    product.name.toLowerCase().includes(searchTerm) ||
                    product.category.toLowerCase().includes(searchTerm) ||
                    (product.description || "").toLowerCase().includes(searchTerm);

                return matchesCategory && matchesSearch;
            });

        productCount.textContent = `${filteredProducts.length} Products`;

        if (filteredProducts.length === 0) {
            shopProductGrid.innerHTML =
                "<p class='shop-empty'>No products found.</p>";
            return;
        }

        shopProductGrid.innerHTML = filteredProducts.map(product => `
            <div class="shop-product-card">
                <div class="shop-product-image">
                    <img src="${getImagePath(product.image)}" alt="${product.name}">
                </div>

                <div class="shop-product-info">
                    <p class="shop-product-category">${product.category}</p>
                    <h3>${product.name}</h3>
                    <p class="shop-product-description">${product.description || ""}</p>

                    <div class="shop-product-bottom">
                        <span>₹${product.price}</span>
                        <button onclick="window.location.href='product.html?id=${product._id}'">
                            View Details
                        </button>
                    </div>
                </div>
            </div>
        `).join("");
    }

    searchInput.addEventListener("input", displayShopProducts);

    filterButtons.forEach(button => {
        button.addEventListener("click", function () {
            selectedCategory = this.dataset.category;

            filterButtons.forEach(item =>
                item.classList.remove("active")
            );

            this.classList.add("active");
            displayShopProducts();
        });
    });

    // Wait until MongoDB products have loaded
    const originalLoadProducts = loadProducts;

    loadProducts = async function () {
        await originalLoadProducts();
        displayShopProducts();
    };
}
