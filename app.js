// Data
const products = [
    {
        id: 1,
        title: "Midnight Rose",
        price: 129.00,
        category: "Floral",
        image: "midnight_rose.png"
    },
    {
        id: 2,
        title: "Ocean Breeze",
        price: 95.00,
        category: "Fresh",
        image: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=600&auto=format&fit=crop"
    },
    {
        id: 3,
        title: "Golden Amber",
        price: 150.00,
        category: "Oriental",
        image: "https://images.unsplash.com/photo-1541643600914-78b084683601?q=80&w=600&auto=format&fit=crop"
    },
    {
        id: 4,
        title: "Citrus Grove",
        price: 85.00,
        category: "Citrus",
        image: "https://images.unsplash.com/photo-1587017539504-67cfbddac569?q=80&w=600&auto=format&fit=crop"
    },
    {
        id: 5,
        title: "Vanilla Dream",
        price: 110.00,
        category: "Gourmand",
        image: "vanilla_dream.png"
    },
    {
        id: 6,
        title: "Oud Royale",
        price: 200.00,
        category: "Woody",
        image: "https://images.unsplash.com/photo-1590156546946-ce55a12a6a5d?q=80&w=600&auto=format&fit=crop"
    }
];

// State
let cart = [];
let isCartOpen = false;

// RAG State
let ragContext = []; // Array of text chunks
let ragFilename = "";

// Elements
const productGrid = document.getElementById('product-grid');
const cartSidebar = document.getElementById('cart-sidebar');
const cartOverlay = document.getElementById('cart-overlay');
const cartBadge = document.getElementById('cart-badge');
const cartItemsContainer = document.getElementById('cart-items');
const cartTotalPrice = document.getElementById('cart-total-price');

// Chat Elements
const chatWidget = document.getElementById('chat-widget');
const chatToggle = document.getElementById('chat-toggle');
const chatWindow = document.getElementById('chat-window');
const chatClose = document.getElementById('chat-close');
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');
const uploadBtn = document.getElementById('upload-btn');
const ragFile = document.getElementById('rag-file');
const fileStatus = document.getElementById('file-status');
const apiKeyInput = document.getElementById('api-key');

// Initialization
function init() {
    renderProducts();
    updateCartUI();
    setupEventListeners();
    setupChatListeners();
    // Index Products for Chat immediately
    indexProductsForChat();
}

function indexProductsForChat() {
    const productDescriptions = products.map(p =>
        `Product: ${p.title} (${p.category}). Price: $${p.price}. A ${p.category} fragrance available in our store.`
    );
    ragContext = [...ragContext, ...productDescriptions];
    console.log("Indexed products into knowledge base:", ragContext.length);
}

// Rendering
function renderProducts() {
    productGrid.innerHTML = products.map(product => `
        <article class="product-card">
            <div class="product-image-wrapper">
                <img src="${product.image}" alt="${product.title}" class="product-image" loading="lazy">
            </div>
            <div class="product-info">
                <div class="product-meta">
                    <div>
                        <h3 class="product-title">${product.title}</h3>
                        <p class="product-category">${product.category}</p>
                    </div>
                    <span class="product-price">$${product.price}</span>
                </div>
                <button class="btn-primary w-full" onclick="addToCart(${product.id})">
                    Add to Cart
                </button>
            </div>
        </article>
    `).join('');
}

function renderCartItems() {
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<div class="empty-state">Your cart is empty.</div>';
        return;
    }

    cartItemsContainer.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${item.image}" alt="${item.title}" class="cart-item-img">
            <div class="cart-item-details">
                <div class="product-title">${item.title}</div>
                <div class="cart-item-price">$${item.price}</div>
                <div class="cart-controls">
                    <button class="qty-btn" onclick="updateQuantity(${item.id}, -1)">-</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
                </div>
            </div>
        </div>
    `).join('');
}

// Logic
window.addToCart = (productId) => {
    const product = products.find(p => p.id === productId);
    const existingItem = cart.find(item => item.id === productId);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    updateCartUI();
    openCart();
};

window.updateQuantity = (productId, change) => {
    const itemIndex = cart.findIndex(item => item.id === productId);
    if (itemIndex > -1) {
        cart[itemIndex].quantity += change;
        if (cart[itemIndex].quantity <= 0) {
            cart.splice(itemIndex, 1);
        }
        updateCartUI();
    }
};

function updateCartUI() {
    const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Update Badge
    cartBadge.textContent = totalQty;
    cartBadge.style.display = totalQty > 0 ? 'block' : 'none';

    // Update Total
    cartTotalPrice.textContent = `$${totalPrice.toFixed(2)}`;

    renderCartItems();
}

function openCart() {
    cartSidebar.classList.add('open');
    cartOverlay.classList.add('open');
    isCartOpen = true;
}

function closeCart() {
    cartSidebar.classList.remove('open');
    cartOverlay.classList.remove('open');
    isCartOpen = false;
}

// Chat & RAG Logic
function toggleChat() {
    chatWindow.classList.toggle('open');
    // Scroll to bottom when opening
    if (chatWindow.classList.contains('open')) {
        setTimeout(() => {
            if (chatMessages) chatMessages.scrollTop = chatMessages.scrollHeight;
        }, 100);
    }
}

function addMessage(text, type) {
    if (!chatMessages) return;
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message', type);
    msgDiv.textContent = text;
    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function handleFileUpload(event) {
    try {
        const file = event.target.files[0];
        if (!file) return;

        ragFilename = file.name;
        if (fileStatus) fileStatus.textContent = `Reading: ${file.name}...`;

        const text = await file.text();
        // Simple Chunking: Split by double newlines or periods
        ragContext = text.split(/[\n.]+/).filter(chunk => chunk.trim().length > 10);

        if (fileStatus) fileStatus.textContent = `Context Loaded: ${ragFilename} (${ragContext.length} chunks)`;
        addMessage(`System: I've read "${ragFilename}". Ask me anything about it!`, 'system');
    } catch (err) {
        addMessage(`System: Error reading file - ${err.message}`, 'system');
    }
}

function retrieveContext(query) {
    if (!ragContext || ragContext.length === 0) return null;

    const queryWords = query.toLowerCase().split(/\s+/);

    // Scored chunks
    const scoredChunks = ragContext.map(chunk => {
        const chunkLower = chunk.toLowerCase();
        let score = 0;
        queryWords.forEach(word => {
            if (chunkLower.includes(word)) score++;
        });
        return { chunk, score };
    });

    scoredChunks.sort((a, b) => b.score - a.score);

    // Return top match if it has any relevance
    if (scoredChunks[0] && scoredChunks[0].score > 0) {
        return scoredChunks.slice(0, 3).map(c => c.chunk).join(' ... ');
    }
    return null;
}

async function handleChat() {
    try {
        const query = chatInput.value.trim();
        if (!query) return;

        // User Message
        addMessage(query, 'user');
        chatInput.value = '';

        // Retrieval
        const context = retrieveContext(query);
        const apiKey = apiKeyInput ? apiKeyInput.value.trim() : "";

        if (apiKey) {
            // AI Generation
            addMessage("Thinking...", 'system');
            try {
                const prompt = `Context: ${context || "No specific context available."}\n\nUser Question: ${query}\n\nAnswer the question based on the context if available, or use your general knowledge about perfumes.`;
                const response = await callGeminiAPI(apiKey, prompt);

                // Remove "Thinking..." message safely
                if (chatMessages.lastElementChild && chatMessages.lastElementChild.textContent === "Thinking...") {
                    chatMessages.lastElementChild.remove();
                }

                addMessage(response, 'system');
            } catch (e) {
                // Remove "Thinking..." message safely
                if (chatMessages.lastElementChild && chatMessages.lastElementChild.textContent === "Thinking...") {
                    chatMessages.lastElementChild.remove();
                }
                addMessage("Error connecting to AI: " + e.message, 'system');
            }
        } else {
            // Simple Fallback (Keyword Match Display)
            if (context) {
                setTimeout(() => addMessage(`Based on knowledge base: "...${context}..."`, 'system'), 500);
            } else {
                setTimeout(() => addMessage("I couldn't find specific info in my knowledge base. Try uploading a guide or asking about 'Midnight Rose'!", 'system'), 500);
            }
        }
    } catch (err) {
        console.error(err);
        addMessage("System Error: " + err.message, 'system');
    }
}

async function callGeminiAPI(key, prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
    const payload = {
        contents: [{ parts: [{ text: prompt }] }]
    };

    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error('API Request Failed');
    const data = await res.json();
    return data.candidates[0].content.parts[0].text;
}


function setupChatListeners() {
    if (!chatWidget) return;

    chatWidget.addEventListener('click', (e) => {
        // Prevent closing if clicking inside window
        if (e.target.closest('.chat-window') || e.target.closest('.chat-toggle')) return;
        // Optional: Close if clicking outside? For now only toggle button.
    });

    if (chatToggle) chatToggle.addEventListener('click', toggleChat);
    if (chatClose) chatClose.addEventListener('click', toggleChat);

    if (uploadBtn) uploadBtn.addEventListener('click', () => ragFile && ragFile.click());
    if (ragFile) ragFile.addEventListener('change', handleFileUpload);

    if (sendBtn) sendBtn.addEventListener('click', handleChat);
    if (chatInput) chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleChat();
    });
}

// Event Listeners
function setupEventListeners() {
    const cartBtn = document.getElementById('cart-btn');
    if (cartBtn) cartBtn.addEventListener('click', openCart);

    const closeCartBtn = document.getElementById('close-cart-btn');
    if (closeCartBtn) closeCartBtn.addEventListener('click', closeCart);

    if (cartOverlay) cartOverlay.addEventListener('click', closeCart);

    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) checkoutBtn.addEventListener('click', () => {
        if (cart.length === 0) return;
        alert(`Thank you for your purchase! Total: ${cartTotalPrice.textContent}`);
        cart = [];
        updateCartUI();
        closeCart();
    });
}

// Start
init();
