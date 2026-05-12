// public/script.js

let globalVinyls = [];
let showOnlyInStock = false;
let userWishlistIds = []; 
let carouselInterval;
let autoScrollStarted = false; 
const AUTO_SCROLL_SPEED = 1.3; 

// ==========================================
// 0. TOAST NOTIFICATIONS (A Mágica!)
// ==========================================
function showToast(message, type = 'success') {
    // 1. Cria o contentor se ele não existir
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    // 2. Cria o Toast
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    // Ícones por tipo
    let icon = '✨';
    if (type === 'success') icon = '✅';
    if (type === 'error') icon = '❌';
    if (type === 'info') icon = 'ℹ️';

    toast.innerHTML = `
        <div class="toast-content">
            <span style="font-size: 1.2rem;">${icon}</span>
            <span>${message}</span>
        </div>
        <button class="toast-close" onclick="this.parentElement.style.animation='fadeOutToast 0.3s forwards'; setTimeout(() => this.parentElement.remove(), 300)">&times;</button>
        <div class="toast-progress"></div>
    `;

    container.appendChild(toast);

    // 3. Remove automaticamente após 3 segundos
    setTimeout(() => {
        if (document.body.contains(toast)) {
            toast.style.animation = 'fadeOutToast 0.3s forwards';
            setTimeout(() => toast.remove(), 300);
        }
    }, 3000);
}

// ==========================================
// 1. INICIALIZAR DADOS
// ==========================================
async function renderVinyls() {
    const grid = document.getElementById('vinylGrid');
    const carousel = document.getElementById('vinylCarousel');
    
    if (!grid && !carousel) return; 

    try {
        const response = await fetch('/api/employee/vinyls');
        globalVinyls = await response.json();
        
        if (grid) { populateArtistDropdown(); drawGrid(); }
        if (carousel) { drawCarousel(); if (!autoScrollStarted) startAutoScroll(); }
    } catch (error) {
        if(grid) grid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1;">Failed to load the catalog.</div>';
    }
}

// ==========================================
// 2. CARRINHO FULL-STACK
// ==========================================
function initCart() {
    if (!document.getElementById('cartSidebar')) {
        const sidebar = document.createElement('div');
        sidebar.id = 'cartSidebar';
        sidebar.className = 'cart-sidebar';
        
        sidebar.innerHTML = `
            <div class="cart-header">
                <h2>Your <span>Cart</span></h2>
                <button onclick="toggleCart(false)" class="close-cart">&times;</button>
            </div>
            <div class="cart-items" id="cartItemsContainer">
                <div class="empty-state" style="margin-top:auto; margin-bottom:auto;">Loading cart...</div>
            </div>
            <div class="cart-footer">
                <div class="cart-total">Total: <span>$<span id="cartTotal">0.00</span></span></div>
                <button class="cta-button checkout-btn" id="cartProceedBtn" onclick="openCheckoutModal()">
                    Proceed to Checkout
                </button>
            </div>
        `;
        document.body.appendChild(sidebar);

        const overlay = document.createElement('div');
        overlay.id = 'cartOverlay';
        overlay.className = 'cart-overlay';
        overlay.onclick = () => toggleCart(false);
        document.body.appendChild(overlay);
    }
    fetchCart(); 
}

function toggleCart(forceOpen) {
    const sidebar = document.getElementById('cartSidebar');
    const overlay = document.getElementById('cartOverlay');
    const isOpen = sidebar.classList.contains('active');
    
    if (forceOpen === true || !isOpen) {
        sidebar.classList.add('active');
        overlay.classList.add('active');
        fetchCart(); 
    } else {
        sidebar.classList.remove('active');
        overlay.classList.remove('active');
    }
}

async function fetchCart() {
    const userStr = localStorage.getItem('user');
    if (!userStr) return; 
    const user = JSON.parse(userStr);
    try {
        const res = await fetch(`/api/cart/${user.id}`);
        const cartItems = await res.json();
        renderCartUI(cartItems);
    } catch (err) { console.error(err); }
}

async function addToCart(vinylId) {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
        showToast("Please Login or Register to add items to your cart!", "info");
        setTimeout(() => window.location.href = '/login', 1500); // Espera um pouco para a pessoa ler
        return;
    }
    
    const user = JSON.parse(userStr);
    const qtyInput = document.getElementById('buyQuantity');
    const quantity = qtyInput ? parseInt(qtyInput.value) : 1;
    const vinyl = globalVinyls.find(v => v.id == vinylId);
    if (!vinyl) return;

    try {
        const response = await fetch('/api/cart/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: user.id, vinylId: vinyl.id, quantity: quantity })
        });
        if (response.ok) {
            toggleCart(true); 
            showToast("Item added to cart!", "success"); // Notificação suave!
        }
        else showToast("Failed to add to cart.", "error");
    } catch (err) { 
        console.error(err); 
        showToast("Server error. Try again later.", "error");
    }
}

async function removeFromCart(cartId) {
    try {
        await fetch(`/api/cart/${cartId}`, { method: 'DELETE' });
        fetchCart(); 
        showToast("Item removed from cart.", "info");
    } catch (err) { console.error(err); }
}

function renderCartUI(cartItems) {
    const container = document.getElementById('cartItemsContainer');
    const totalEl = document.getElementById('cartTotal');
    const badge = document.getElementById('cartBadge');
    const navBtn = document.getElementById('cartNavBtn');
    const proceedBtn = document.getElementById('cartProceedBtn');

    if (!container) return;
    container.innerHTML = '';
    let total = 0; let totalItems = 0;

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
        container.innerHTML = '<div class="empty-state" style="margin-top:auto; margin-bottom:auto;">Your cart is empty.<br><span style="font-size:2rem;display:block;margin-top:1rem;">🛒</span></div>';
        proceedBtn.disabled = true; proceedBtn.style.opacity = '0.5';
    } else {
        proceedBtn.disabled = false; proceedBtn.style.opacity = '1';
        cartItems.forEach(item => {
            total += parseFloat(item.price) * parseInt(item.quantity);
            totalItems += parseInt(item.quantity);
            container.innerHTML += `
                <div class="cart-item">
                    <img src="${item.cover_image || 'https://via.placeholder.com/150'}">
                    <div class="cart-item-info">
                        <h4>${item.title}</h4><p>${item.artist}</p><div class="cart-item-price">$${item.price}</div>
                    </div>
                    <div class="cart-item-actions">
                        <span class="cart-qty">Qty: ${item.quantity}</span>
                        <button class="remove-item" onclick="removeFromCart(${item.cart_id})">Remove</button>
                    </div>
                </div>`;
        });
    }

    totalEl.textContent = total.toFixed(2);
    if (badge) {
        badge.textContent = totalItems;
        if (totalItems > 0) {
            badge.style.display = 'inline-block';
            if(navBtn) { navBtn.style.color = 'var(--text)'; navBtn.style.fontWeight = '600'; }
        } else {
            badge.style.display = 'none';
            if(navBtn) { navBtn.style.color = ''; navBtn.style.fontWeight = ''; }
        }
    }
}

// ==========================================
// 3. SISTEMA DE CHECKOUT E MORADA
// ==========================================
async function openCheckoutModal() {
    toggleCart(false); 
    
    const userStr = localStorage.getItem('user');
    if (!userStr) {
        showToast("Please login to proceed to checkout.", "info");
        setTimeout(() => window.location.href = '/login', 1500);
        return;
    }
    const user = JSON.parse(userStr);

    let dbAddress = '', dbCity = '', dbZip = '', dbCountry = '';

    try {
        const res = await fetch(`/api/user/profile/${user.id}`);
        if (res.ok) {
            const dbUser = await res.json();
            dbAddress = dbUser.address || '';
            dbCity = dbUser.city || '';
            dbZip = dbUser.postal_code || '';
            dbCountry = dbUser.country || '';
        }
    } catch (err) {}
    
    if (!document.getElementById('checkoutModal')) {
        const modal = document.createElement('div');
        modal.id = 'checkoutModal';
        modal.className = 'checkout-modal-wrapper'; 
        
        modal.innerHTML = `
            <div class="glass-container checkout-modal-content">
                <h2 style="font-family:'Bebas Neue', sans-serif; letter-spacing:1px; margin-bottom: 0.5rem; text-transform: uppercase;">Shipping <span style="color:var(--accent);">Details</span></h2>
                
                <input type="text" id="chkAddress" placeholder="Street Address" value="${dbAddress}">
                <input type="text" id="chkCity" placeholder="City" value="${dbCity}">
                
                <div style="display:flex; gap:1rem;">
                    <input type="text" id="chkZip" placeholder="Postal Code" style="width:50%;" value="${dbZip}">
                    <input type="text" id="chkCountry" placeholder="Country" style="width:50%;" value="${dbCountry}">
                </div>
                
                <div style="display:flex; gap:1rem; margin-top: 1.5rem;">
                    <button class="cta-button" id="finalPayBtn" onclick="submitFinalCheckout()">Confirm & Pay</button>
                    <button class="btn-sm" onclick="closeCheckoutModal()" style="margin: 0;">Cancel</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    } else {
        document.getElementById('chkAddress').value = dbAddress;
        document.getElementById('chkCity').value = dbCity;
        document.getElementById('chkZip').value = dbZip;
        document.getElementById('chkCountry').value = dbCountry;
    }
    
    document.getElementById('checkoutModal').classList.add('active');
}

function closeCheckoutModal() {
    const modal = document.getElementById('checkoutModal');
    if (modal) modal.classList.remove('active');
}

async function submitFinalCheckout() {
    const address = document.getElementById('chkAddress').value;
    const city = document.getElementById('chkCity').value;
    const zip = document.getElementById('chkZip').value;
    const country = document.getElementById('chkCountry').value;

    if (!address || !city || !zip || !country) {
        showToast("Please fill in all shipping details.", "error");
        return;
    }

    const userStr = localStorage.getItem('user');
    if (!userStr) return;
    const user = JSON.parse(userStr);
    
    const btn = document.getElementById('finalPayBtn');
    btn.innerHTML = 'Processing...';
    btn.disabled = true;

    try {
        const response = await fetch('/api/cart/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                userId: user.id, address: address, city: city, postalCode: zip, country: country
            })
        });
        
        if (response.ok) {
            setTimeout(() => {
                // SUCESSO! Toast espetacular
                showToast("Payment Successful! Your order is being prepared.", "success");
                
                closeCheckoutModal();
                btn.innerHTML = 'Confirm & Pay';
                btn.disabled = false;
                
                document.getElementById('chkAddress').value = '';
                document.getElementById('chkCity').value = '';
                document.getElementById('chkZip').value = '';
                document.getElementById('chkCountry').value = '';
                
                globalVinyls = []; 
                renderVinyls(); 
                fetchCart(); 
                if (window.location.pathname.includes('/product')) renderProductPage();
                
            }, 1000);
        } else {
            showToast("Checkout failed! Please try again.", "error");
            btn.innerHTML = 'Confirm & Pay';
            btn.disabled = false;
        }
    } catch (err) { console.error(err); }
}

// ==========================================
// 4. PÁGINA DO PRODUTO 
// ==========================================
async function renderProductPage() {
    const container = document.getElementById('productContainer');
    if (!container) return; 

    const urlParams = new URLSearchParams(window.location.search);
    const vinylId = urlParams.get('id');
    if (!vinylId) { container.innerHTML = '<div class="empty-state">Product not found.</div>'; return; }

    try {
        if (globalVinyls.length === 0) {
            const res = await fetch('/api/employee/vinyls');
            globalVinyls = await res.json();
        }
        const vinyl = globalVinyls.find(v => v.id == vinylId);
        if (!vinyl) { container.innerHTML = '<div class="empty-state">Product not found.</div>'; return; }

        const maxQty = vinyl.stock_quantity;
        const isOutOfStock = maxQty <= 0;
        const imgSrc = vinyl.cover_image || vinyl.cover_url || 'https://via.placeholder.com/500';
        const isLowStock = isOutOfStock ? 'Out of Stock' : `In Stock: ${maxQty} units`;
        const stockColor = isOutOfStock ? '#ef4444' : '#22c55e'; 

        container.innerHTML = `
            <div style="width: 100%; grid-column: 1 / -1; margin-bottom: 0.5rem;">
                <button class="btn-sm" onclick="window.history.back()" style="margin:0; padding: 0.5rem 1.2rem; border-radius: 50px;">&#x2190; Back</button>
            </div>
            <div style="flex: 1; min-width: 300px; display: flex; justify-content: center; align-items: flex-start;">
                <img src="${imgSrc}" style="width: 100%; max-width: 450px; aspect-ratio: 1/1; object-fit: cover; border-radius: 20px; box-shadow: 0 30px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05);">
            </div>
            <div style="flex: 1.2; display: flex; flex-direction: column; justify-content: center; min-width: 300px;">
                <p class="hero-eyebrow" style="margin-bottom: 1rem;">${vinyl.artist}</p>
                <h1 style="font-family: 'Bebas Neue', sans-serif; font-size: clamp(3rem, 5vw, 4.5rem); line-height: 1; margin-bottom: 1rem; letter-spacing: 2px;">${vinyl.title}</h1>
                <p style="font-size: 2.5rem; color: var(--accent); font-family: 'Bebas Neue', sans-serif; letter-spacing: 1px; margin-bottom: 1.5rem;">$${vinyl.price}</p>
                <p style="color: var(--text-muted); line-height: 1.8; margin-bottom: 2.5rem; font-size: 1.05rem;">Experience the raw, high-fidelity sound of <strong>${vinyl.title}</strong> by ${vinyl.artist}.</p>
                <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 2rem; font-size: 0.85rem; font-weight: bold; letter-spacing: 0.1em; text-transform: uppercase; color: ${stockColor};">
                    <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${stockColor}; box-shadow: 0 0 12px ${stockColor};"></span>
                    <span>${isLowStock}</span>
                </div>
                <div style="display: flex; gap: 1rem; align-items: stretch; max-width: 400px; margin-top: 1rem;">
                    <div style="display: flex; align-items: center; background: rgba(0,0,0,0.3); border: 1px solid var(--border); border-radius: 50px; padding: 0.1rem; overflow: hidden; ${isOutOfStock ? 'opacity: 0.5;' : ''}">
                        <button onclick="changeQty(-1, ${maxQty})" style="background:none;border:none;font-size:1.3rem;color:#888;cursor:pointer;padding:0.6rem 1.2rem;" ${isOutOfStock ? 'disabled' : ''}>&#x2212;</button>
                        <input type="text" id="buyQuantity" value="1" readonly style="width:40px;text-align:center;font-size:1.1rem;font-weight:bold;background:none;border:none;color:white;padding:0;pointer-events:none;">
                        <button onclick="changeQty(1, ${maxQty})" style="background:none;border:none;font-size:1.3rem;color:var(--accent);font-weight:bold;cursor:pointer;padding:0.6rem 1.2rem;" ${isOutOfStock ? 'disabled' : ''}>+</button>
                    </div>
                    <button class="cta-button" style="flex: 1; border-radius: 10px;" onclick="addToCart(${vinyl.id})" ${isOutOfStock ? 'disabled' : ''}>Add to Cart</button>
                </div>
            </div>`;
    } catch (err) {}
}

function changeQty(amount, maxStock) {
    const input = document.getElementById('buyQuantity');
    if (!input) return;
    let newValue = (parseInt(input.value) || 1) + amount;
    if (newValue < 1) newValue = 1;
    if (maxStock > 0 && newValue > maxStock) newValue = maxStock;
    input.value = newValue;
}

// ==========================================
// 5. DESENHAR A GRELHA E CARROSSEL 
// ==========================================
function populateArtistDropdown() {
    const select = document.getElementById('artistSelect');
    if (!select) return;
    const artists = [...new Set(globalVinyls.map(v => v.artist))].filter(Boolean).sort();
    select.innerHTML = '<option value="" style="background: #111;">All Artists</option>';
    artists.forEach(artist => {
        const option = document.createElement('option');
        option.value = artist.toLowerCase(); 
        option.textContent = artist;
        option.style.background = '#111'; 
        select.appendChild(option);
    });
}
function drawCarousel() {
    const carousel = document.getElementById('vinylCarousel');
    if (!carousel) return;
    carousel.innerHTML = ''; 
    const bestVinyls = globalVinyls.slice(0, 10);
    if (bestVinyls.length === 0) return;
    bestVinyls.forEach((v, i) => carousel.appendChild(createCardHTML(v, i)));
    for(let i = 0; i < Math.min(bestVinyls.length, 3); i++) {
        const clone = carousel.children[i].cloneNode(true);
        clone.onclick = (e) => { if(!e.target.closest('.add-cart-btn')) window.location.href = `/product?id=${bestVinyls[i].id}`; };
        carousel.appendChild(clone);
    }
}
function startAutoScroll() {
    const carousel = document.getElementById('vinylCarousel');
    if (!carousel) return;
    autoScrollStarted = true;
    carousel.style.scrollSnapType = 'none';
    carousel.style.scrollBehavior = 'auto'; 
    const moveCarousel = () => {
        carousel.scrollLeft += AUTO_SCROLL_SPEED;
        if (carousel.scrollLeft >= globalVinyls.slice(0, 10).length * 312) carousel.scrollLeft = 0; 
    };
    carouselInterval = setInterval(moveCarousel, 20); 
    carousel.addEventListener('mouseenter', () => clearInterval(carouselInterval));
    carousel.addEventListener('mouseleave', () => carouselInterval = setInterval(moveCarousel, 20));
}
function drawGrid() {
    const grid = document.getElementById('vinylGrid');
    if (!grid) return;
    grid.innerHTML = ''; 
    const term = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const artist = (document.getElementById('artistSelect')?.value || '');
    const filtered = globalVinyls.filter(v => {
        const titleMatch = (v.title || '').toLowerCase().includes(term);
        const artistMatch = (v.artist || '').toLowerCase().includes(term);
        const selArtistMatch = artist === '' || (v.artist || '').toLowerCase() === artist;
        const stockMatch = showOnlyInStock ? v.stock_quantity > 0 : true;
        return (titleMatch || artistMatch) && selArtistMatch && stockMatch;
    });
    if (filtered.length === 0) { grid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1;">No vinyls found.</div>'; return; }
    filtered.forEach((v, i) => grid.appendChild(createCardHTML(v, i)));
}
function createCardHTML(vinyl, index) {
    const card = document.createElement('div');
    card.className = 'vinyl-card';
    card.style.animationDelay = `${(index % 4) * 0.08}s`;
    card.classList.add('card-enter');
    card.style.cursor = 'pointer'; 
    
    card.onclick = (e) => {
        if(e.target.closest('.add-cart-btn') || e.target.closest('.wish-btn')) return;
        window.location.href = `/product?id=${vinyl.id}`;
    };

    const isLowStock = vinyl.stock_quantity <= 0 ? 'low' : '';
    
    // VERIFICAÇÃO: Se o ID estiver na lista, o coração fica cheio (♥), senão fica vazio (♡)
    const isFavorited = userWishlistIds.includes(vinyl.id);
    const heartIcon = isFavorited ? '♥' : '♡';
    const activeClass = isFavorited ? 'active' : '';
    
    card.innerHTML = `
        <div class="vinyl-card-img-wrap">
            <img src="${vinyl.cover_image || 'https://via.placeholder.com/500'}">
            <button class="wish-btn ${activeClass}" onclick="handleWishlistToggle(${vinyl.id}, this)">${heartIcon}</button>
        </div>
        <h3>${vinyl.title}</h3>
        <p class="artist-name">${vinyl.artist}</p>
        <div class="vinyl-card-info">
            <p class="price">$${vinyl.price}</p>
            <p class="stock ${isLowStock}">Stock: ${vinyl.stock_quantity}</p>
        </div>
        <button class="add-cart-btn" onclick="window.location.href='/product?id=${vinyl.id}'">
            <span>View Details</span>
        </button>`;
    return card;
}

async function fetchUserWishlist() {
    const userStr = localStorage.getItem('user');
    if (!userStr) return;
    const user = JSON.parse(userStr);

    try {
        const res = await fetch(`/api/user/wishlist/${user.id}`);
        if (res.ok) {
            const wishlist = await res.json();
            // Guardamos apenas os IDs para ser mais fácil comparar depois
            userWishlistIds = wishlist.map(item => item.id);
        }
    } catch (err) {
        console.error("Erro ao carregar favoritos:", err);
    }
}

// Função para tratar do clique no coração
async function handleWishlistToggle(vinylId, btn) {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
        showToast("Please login to save favorites", "info");
        return;
    }
    const user = JSON.parse(userStr);

    try {
        const res = await fetch('/api/user/wishlist/toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: user.id, vinylId: vinylId })
        });
        const data = await res.json();
        
        if (data.status === 'added') {
            btn.innerHTML = '♥';
            btn.classList.add('active');
            showToast("Added to Wishlist!", "success");
        } else {
            btn.innerHTML = '♡';
            btn.classList.remove('active');
            showToast("Removed from Wishlist", "info");
        }
    } catch (err) { console.error(err); }
}
function filterVinyls() { drawGrid(); }
function toggleStockFilter() {
    showOnlyInStock = !showOnlyInStock;
    const btn = document.getElementById('stockToggleBtn');
    btn.classList.toggle('solid', showOnlyInStock);
    btn.innerHTML = showOnlyInStock ? '✓ In Stock Only' : 'In Stock Only';
    drawGrid(); 
}

// ==========================================
// 6. BARRA DE NAVEGAÇÃO E CARRINHO INJECT
// ==========================================
function checkLoginStatus() {
    const userStr = localStorage.getItem('user');
    const navLinks = document.getElementById('navLinks');
    const loginItem = document.getElementById('loginItem');

    if (!navLinks) return;
    if (userStr) {
        const cartLi = document.createElement('li');
        cartLi.innerHTML = `<a href="#" onclick="event.preventDefault(); toggleCart()" id="cartNavBtn" style="display: flex; align-items: center; gap: 0.5rem; transition: 0.3s;">CART <span id="cartBadge" style="display:none; background: var(--accent); color: white; padding: 0.1rem 0.5rem; border-radius: 50px; font-size: 0.75rem; font-weight: bold;">0</span></a>`;
        navLinks.insertBefore(cartLi, loginItem || navLinks.lastElementChild);
    
        const user = JSON.parse(userStr);
        if (loginItem) loginItem.remove();
        if (user.role === 1 || user.role === 2) {
            const staffLi = document.createElement('li');
            staffLi.innerHTML = `<a href="/employee">Staff Panel</a>`;
            navLinks.appendChild(staffLi);
        }
        if (user.role === 1) {
            const adminLi = document.createElement('li');
            adminLi.innerHTML = `<a href="/admin">Admin Panel</a>`;
            navLinks.appendChild(adminLi);
        }
        const nameLi = document.createElement('li');
        nameLi.innerHTML = `<a href="/profile" class="active-user">${user.name}</a>`;
        navLinks.appendChild(nameLi);

        const logoutLi = document.createElement('li');
        logoutLi.innerHTML = `<button onclick="logout()" class="logout-btn">Logout</button>`;
        navLinks.appendChild(logoutLi);
    }
}
function logout() { localStorage.removeItem('user'); window.location.href = '/'; }

document.addEventListener('DOMContentLoaded', () => {
    checkLoginStatus(); // 1º Injeta a Navbar e cria a bolinha do carrinho
    initCart();         // 2º Cria a gaveta e vai buscar os itens (já encontra a bolinha!)
    renderVinyls();     // 3º Desenha os cartões da loja
    renderProductPage();// 4º Desenha a página do produto individual
});