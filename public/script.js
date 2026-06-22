// script.js - shared JavaScript used across all pages

// apply saved dark mode immediately so there is no flash on load
(function() {
    if (localStorage.getItem('darkMode') === 'true') {
        document.documentElement.setAttribute('data-theme', 'dark');
    }
})();

// API base URL
var API_URL = '/api';

// get the JWT token from localStorage
function getToken() {
    return localStorage.getItem('token');
}

// get the current logged in user info
function getUser() {
    var userStr = localStorage.getItem('user');
    if (!userStr) return null;
    try {
        return JSON.parse(userStr);
    } catch (e) {
        return null;
    }
}

// check if user is logged in
function isLoggedIn() {
    return getToken() !== null;
}

// check if the logged in user is admin
function isAdmin() {
    var user = getUser();
    return user && user.role === 'admin';
}

// save token and user info after login
function saveLoginData(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
}

// remove login data on logout
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login.html';
}

// make an authenticated API request
async function apiRequest(method, endpoint, body) {
    var options = {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    // add authorization header if we have a token
    var token = getToken();
    if (token) {
        options.headers['Authorization'] = 'Bearer ' + token;
    }

    if (body) {
        options.body = JSON.stringify(body);
    }

    try {
        var response = await fetch(API_URL + endpoint, options);
        var data = await response.json();

        // if token expired or invalid, redirect to login
        // but don't redirect for auth routes (login/register return 401 for bad credentials)
        if (response.status === 401 && !endpoint.startsWith('/auth/')) {
            logout();
            return null;
        }

        return { ok: response.ok, status: response.status, data: data };
    } catch (error) {
        console.log('API request failed:', error.message);
        return null;
    }
}

// show an alert message in a container element
function showAlert(containerId, message, type) {
    var container = document.getElementById(containerId);
    if (!container) return;

    var alertType = type || 'error';
    container.innerHTML = '<div class="alert alert-' + alertType + '">' + message + '</div>';

    // auto hide after 4 seconds
    setTimeout(function() {
        container.innerHTML = '';
    }, 4000);
}

// cart functions using localStorage
function getCart() {
    var cartStr = localStorage.getItem('cart');
    if (!cartStr) return [];
    try {
        return JSON.parse(cartStr);
    } catch (e) {
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();
}

function addToCart(food) {
    if (!isLoggedIn()) {
        alert('Please login to add items to your cart.');
        window.location.href = '/login.html';
        return;
    }

    var cart = getCart();

    // check if item already in cart
    var existingIndex = -1;
    for (var i = 0; i < cart.length; i++) {
        if (cart[i].id === food.id) {
            existingIndex = i;
            break;
        }
    }

    if (existingIndex >= 0) {
        cart[existingIndex].quantity += 1;
    } else {
        cart.push({
            id: food.id,
            name: food.name,
            price: food.price,
            image_url: food.image_url,
            quantity: 1
        });
    }

    saveCart(cart);
    showCartNotification(food.name);
}

function removeFromCart(foodId) {
    var cart = getCart();
    var newCart = cart.filter(function(item) {
        return item.id !== foodId;
    });
    saveCart(newCart);
}

function updateCartQuantity(foodId, newQuantity) {
    if (newQuantity < 1) {
        removeFromCart(foodId);
        return;
    }

    var cart = getCart();
    for (var i = 0; i < cart.length; i++) {
        if (cart[i].id === foodId) {
            cart[i].quantity = newQuantity;
            break;
        }
    }
    saveCart(cart);
}

function getCartTotal() {
    var cart = getCart();
    var total = 0;
    for (var i = 0; i < cart.length; i++) {
        total += cart[i].price * cart[i].quantity;
    }
    return total;
}

function getCartItemCount() {
    var cart = getCart();
    var count = 0;
    for (var i = 0; i < cart.length; i++) {
        count += cart[i].quantity;
    }
    return count;
}

// update the cart count badge in navbar
function updateCartBadge() {
    var badge = document.getElementById('cart-count');
    if (badge) {
        var count = getCartItemCount();
        badge.textContent = count > 0 ? count : '';
        badge.style.display = count > 0 ? 'inline' : 'none';
    }
}

// show a small popup when item added to cart
function showCartNotification(foodName) {
    var existing = document.getElementById('cart-notification');
    if (existing) existing.remove();

    var notification = document.createElement('div');
    notification.id = 'cart-notification';
    notification.style.cssText = 'position:fixed;bottom:20px;right:20px;background:#28a745;color:white;padding:12px 20px;border-radius:6px;font-size:14px;z-index:9999;box-shadow:0 3px 10px rgba(0,0,0,0.2)';
    notification.textContent = foodName + ' added to cart!';
    document.body.appendChild(notification);

    setTimeout(function() {
        notification.remove();
    }, 2500);
}

// format price in Indian Rupees
function formatPrice(price) {
    return '₹' + parseFloat(price).toFixed(2);
}

// format date string to readable format
function formatDate(dateStr) {
    var date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// build an inline SVG avatar with user's initial
function buildAvatarSvg(name) {
    var initial = (name || 'U').charAt(0).toUpperCase();
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#e63946"/><text x="16" y="21" text-anchor="middle" font-size="15" font-family="sans-serif" font-weight="bold" fill="white">' + initial + '</text></svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

// update navbar based on login state
function updateNavbar() {
    var user = getUser();
    var loginLink = document.getElementById('login-link');
    var registerLink = document.getElementById('register-link');
    var userMenu = document.getElementById('user-menu');
    var userNameSpan = document.getElementById('user-name');
    var userAvatar = document.getElementById('user-avatar');
    var adminMenuItem = document.getElementById('admin-menu-item');

    var cartLink = document.getElementById('cart-link');

    if (user) {
        if (loginLink) loginLink.style.display = 'none';
        if (registerLink) registerLink.style.display = 'none';
        if (userMenu) userMenu.style.display = 'flex';
        if (cartLink) cartLink.style.display = 'inline-flex';

        if (userNameSpan) userNameSpan.textContent = user.name.split(' ')[0];

        if (userAvatar) {
            userAvatar.src = user.profile_pic || buildAvatarSvg(user.name);
            userAvatar.onerror = function() {
                this.src = buildAvatarSvg(user.name);
            };
        }

        if (adminMenuItem) {
            adminMenuItem.style.display = user.role === 'admin' ? 'block' : 'none';
        }
    } else {
        if (loginLink) loginLink.style.display = 'inline';
        if (registerLink) registerLink.style.display = 'inline';
        if (userMenu) userMenu.style.display = 'none';
        if (cartLink) cartLink.style.display = 'none';
        if (userNameSpan) userNameSpan.textContent = '';
        if (adminMenuItem) adminMenuItem.style.display = 'none';
    }

    updateCartBadge();
}

// toggle user dropdown open/closed
function toggleUserMenu(e) {
    e.stopPropagation();
    var menu = document.getElementById('user-menu');
    if (menu) menu.classList.toggle('open');
}

// close dropdown when clicking anywhere else on the page
document.addEventListener('click', function() {
    var menu = document.getElementById('user-menu');
    if (menu) menu.classList.remove('open');
});

// toggle dark mode on/off and save preference
function toggleDarkMode() {
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('darkMode', 'false');
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('darkMode', 'true');
    }
    updateDarkToggleIcon();
}

// update the moon/sun icon to match current mode
function updateDarkToggleIcon() {
    var btn = document.getElementById('dark-toggle-btn');
    if (!btn) return;
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    btn.textContent = isDark ? '☀️' : '🌙';
    btn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
}

// inject the dark mode button into navbar or admin sidebar
function injectDarkModeBtn() {
    if (document.getElementById('dark-toggle-btn')) return;

    var btn = document.createElement('button');
    btn.id = 'dark-toggle-btn';
    btn.className = 'dark-toggle';
    btn.onclick = toggleDarkMode;

    var navRight = document.querySelector('.nav-right');
    if (navRight) {
        navRight.insertBefore(btn, navRight.firstChild);
        updateDarkToggleIcon();
        return;
    }

    // admin pages use a sidebar instead of a navbar
    var sidebarLogo = document.querySelector('.sidebar-logo');
    if (sidebarLogo) {
        btn.style.cssText = 'display:block;margin:0 24px 16px;width:calc(100% - 48px);text-align:center;';
        sidebarLogo.insertAdjacentElement('afterend', btn);
        updateDarkToggleIcon();
    }
}

// run updateNavbar when page loads
document.addEventListener('DOMContentLoaded', function() {
    updateNavbar();
    injectDarkModeBtn();
});
