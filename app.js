const products = [
  {id:1,name:"Organic Avocados",category:"food",price:18.50,img:"https://images.unsplash.com/photo-1519162808019-7de1683fa2ad?w=400&q=80",badge:"Organic",desc:"Creamy Hass avocados, freshly sourced from local farms. Rich in healthy fats and nutrients.",rating:5},
  {id:2,name:"Summer Floral Dress",category:"fashion",price:249.99,img:"https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400&q=80",badge:"New",desc:"A stunning floral dress with breathable cotton blend. Perfect for any occasion.",rating:5},
  {id:3,name:"Wireless Headphones",category:"electronics",price:399.00,img:"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80",badge:"Hot",desc:"Premium noise-cancelling wireless headphones with 30-hour battery life.",rating:5,oldPrice:520},
  {id:4,name:"Sourdough Loaf",category:"food",price:22.00,img:"https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=400&q=80",desc:"Artisan slow-fermented sourdough baked fresh daily. Golden crust, soft interior.",rating:4},
  {id:5,name:"Linen Maxi Dress",category:"fashion",price:189.00,img:"https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=400&q=80",badge:"Sale",oldPrice:260,desc:"Elegant linen maxi dress in natural earth tones. Lightweight and stylish.",rating:5},
  {id:6,name:"Smart Watch Pro",category:"electronics",price:650.00,img:"https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80",badge:"New",desc:"Advanced fitness smartwatch with GPS, heart rate monitor, and 7-day battery.",rating:5},
  {id:7,name:"Bamboo Kitchen Set",category:"home",price:85.00,img:"https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80",desc:"Eco-friendly bamboo utensil set for the modern kitchen. Durable and sustainable.",rating:4},
  {id:8,name:"Mixed Berry Box",category:"food",price:35.00,img:"https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=400&q=80",badge:"Fresh",desc:"Hand-picked strawberries, blueberries and raspberries. Rich in antioxidants.",rating:5},
  {id:9,name:"Silk Evening Gown",category:"fashion",price:420.00,img:"https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=400&q=80",badge:"Premium",desc:"Floor-length silk evening gown with delicate embroidery. For special occasions.",rating:5},
  {id:10,name:"4K Webcam",category:"electronics",price:280.00,img:"https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=400&q=80",desc:"Ultra-clear 4K webcam with auto-focus and noise-cancelling microphone.",rating:4},
  {id:11,name:"Scented Candle Set",category:"home",price:65.00,img:"https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400&q=80",desc:"Set of 3 luxury hand-poured soy candles in warm, exotic scents.",rating:5},
  {id:12,name:"Tropical Juice Pack",category:"food",price:28.00,img:"https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&q=80",badge:"Natural",desc:"Cold-pressed tropical fruit juices — mango, pineapple and passion fruit. No additives.",rating:4},
];

let cart = [];
let currentFilter = 'all';
let modalCurrentId = null;

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  renderProducts('all');
  renderPOS();
  
  // Modal add button listener
  document.getElementById('modalAddBtn').addEventListener('click', () => {
    if(modalCurrentId) {
      addToCart(modalCurrentId);
      closeModal();
    }
  });
  
  // Navigation scroll effect
  window.addEventListener('scroll', () => {
    const nav = document.querySelector('nav');
    if(window.scrollY > 50) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }
  });
});

function renderProducts(filter) {
  const grid = document.getElementById('productGrid');
  const filtered = filter === 'all' ? products : products.filter(p => p.category === filter);
  grid.innerHTML = filtered.map(p => `
    <div class="prod-card" onclick="openModal(${p.id})">
      <div class="prod-img-wrap">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
        ${p.badge ? `<span class="prod-badge">${p.badge}</span>` : ''}
      </div>
      <div class="prod-info">
        <p class="prod-category">${p.category}</p>
        <h3 class="prod-name">${p.name}</h3>
        <div class="prod-price">GH₵ ${p.price.toFixed(2)} ${p.oldPrice ? `<del>GH₵ ${p.oldPrice.toFixed(2)}</del>` : ''}</div>
        <div class="prod-footer">
          <span class="stars">${'★'.repeat(p.rating)}</span>
          <button class="add-btn" onclick="event.stopPropagation();addToCart(${p.id})">+ Add</button>
        </div>
      </div>
    </div>
  `).join('');
}

function renderPOS() {
  const grid = document.getElementById('posGrid');
  grid.innerHTML = products.slice(0, 8).map(p => `
    <div class="pos-item" onclick="addToCart(${p.id})">
      <img src="${p.img}" alt="${p.name}" loading="lazy">
      <p class="pos-item-name">${p.name}</p>
      <p class="pos-item-price">GH₵ ${p.price.toFixed(2)}</p>
    </div>
  `).join('');
}

function filterProducts(cat, btn) {
  currentFilter = cat;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  renderProducts(cat);
}

function addToCart(id) {
  const p = products.find(x => x.id === id);
  const existing = cart.find(x => x.id === id);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({...p, qty: 1});
  }
  updateCart();
  showToast(`${p.name} added to cart!`);
}

function updateCart() {
  const container = document.getElementById('cartItems');
  
  if (cart.length === 0) {
    container.innerHTML = '<div class="empty-cart" id="emptyMsg">No items yet. Start shopping ↑</div>';
    document.getElementById('subtotal').textContent = 'GH₵ 0.00';
    document.getElementById('tax').textContent = 'GH₵ 0.00';
    document.getElementById('total').textContent = 'GH₵ 0.00';
    document.getElementById('navCount').textContent = '0';
    return;
  }
  
  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img src="${item.img}" alt="${item.name}">
      <div class="cart-item-info">
        <p class="cart-item-name">${item.name}</p>
        <p class="cart-item-price">GH₵ ${(item.price * item.qty).toFixed(2)}</p>
      </div>
      <div class="qty-ctrl">
        <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
        <span class="qty-num">${item.qty}</span>
        <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
      </div>
      <button class="cart-remove" onclick="removeItem(${item.id})">✕</button>
    </div>
  `).join('');
  
  const sub = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const tax = sub * 0.125;
  const ttl = sub + tax;
  
  document.getElementById('subtotal').textContent = `GH₵ ${sub.toFixed(2)}`;
  document.getElementById('tax').textContent = `GH₵ ${tax.toFixed(2)}`;
  document.getElementById('total').textContent = `GH₵ ${ttl.toFixed(2)}`;
  document.getElementById('navCount').textContent = cart.reduce((s, i) => s + i.qty, 0);
}

function changeQty(id, delta) {
  const item = cart.find(x => x.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(x => x.id !== id);
  updateCart();
}

function removeItem(id) {
  cart = cart.filter(x => x.id !== id);
  updateCart();
}

function clearCart() {
  cart = [];
  updateCart();
}

function checkout() {
  if (cart.length === 0) {
    showToast('Your cart is empty!');
    return;
  }
  // Save cart to localStorage and navigate to checkout page
  localStorage.setItem('ashmartCart', JSON.stringify(cart));
  window.location.href = 'checkout.html';
}

function openModal(id) {
  const p = products.find(x => x.id === id);
  modalCurrentId = id;
  document.getElementById('modalImg').src = p.img;
  document.getElementById('modalCat').textContent = p.category;
  document.getElementById('modalName').textContent = p.name;
  document.getElementById('modalPrice').textContent = `GH₵ ${p.price.toFixed(2)}`;
  document.getElementById('modalDesc').textContent = p.desc;
  document.getElementById('modal').classList.add('active');
}

function closeModal() {
  document.getElementById('modal').classList.remove('active');
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}
