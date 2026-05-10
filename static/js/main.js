/* =============================================
   FOODCLOUD PREMIUM - Main JavaScript
   ============================================= */

/* ========== LOADER ========== */
window.addEventListener('load', () => {
  setTimeout(() => {
    const loader = document.getElementById('loader');
    if (loader) loader.classList.add('hidden');
  }, 2000);
});

/* ========== SCROLL PROGRESS BAR ========== */
window.addEventListener('scroll', () => {
  const el = document.getElementById('scrollProgress');
  if (!el) return;
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  el.style.width = (scrollTop / docHeight * 100) + '%';
});

/* ========== NAVBAR SCROLL EFFECT ========== */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 80) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

/* ========== MOBILE MENU ========== */
const menuBtn = document.getElementById('menuBtn');
const mobileMenu = document.getElementById('mobileMenu');

if (menuBtn) {
  menuBtn.addEventListener('click', () => {
    mobileMenu.classList.toggle('hidden');
    menuBtn.classList.toggle('open');
  });
}

document.querySelectorAll('.mobile-nav-link, .mobile-menu .nav-cta-btn').forEach(link => {
  link.addEventListener('click', () => {
    mobileMenu.classList.add('hidden');
    if (menuBtn) menuBtn.classList.remove('open');
  });
});

/* ========== SMOOTH SCROLL ========== */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const offset = 80;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

/* ========== REVEAL ON SCROLL ========== */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      setTimeout(() => {
        entry.target.classList.add('visible');
      }, i * 80);
    }
  });
}, { threshold: 0.08, rootMargin: '0px 0px -50px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ========== MENU CATEGORY TABS ========== */
const tabBtns = document.querySelectorAll('.tab-btn');
const foodCards = document.querySelectorAll('#foodGrid .food-card');

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const cat = btn.dataset.cat;
    foodCards.forEach(card => {
      const show = cat === 'all' || card.dataset.cat === cat;
      card.style.display = show ? 'block' : 'none';
      if (show) card.style.animation = 'fadeInUp 0.4s ease forwards';
    });
  });
});

/* ========== CART STATE ========== */
let cartItems = [];
let appliedCoupon = null;
let appliedDiscount = 0;

function cartSubtotal() {
  return cartItems.reduce((s, i) => s + i.price * i.qty, 0);
}
function cartTotal() {
  return Math.max(0, cartSubtotal() - appliedDiscount);
}

function updateCartBadges() {
  const count = cartItems.reduce((s, i) => s + i.qty, 0);
  ['cartBadgeNav', 'cartBadgeNavMob'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = count;
    el.classList.toggle('hidden', count === 0);
  });
}

function renderCart() {
  const itemsEl = document.getElementById('cartItems');
  const emptyEl = document.getElementById('cartEmpty');
  const footerEl = document.getElementById('cartFooter');
  const subtotalEl = document.getElementById('subtotalAmt');
  const totalEl = document.getElementById('totalAmt');
  const discountRow = document.getElementById('discountRow');
  const discountAmt = document.getElementById('discountAmt');
  const discountMsg = document.getElementById('discountMsg');

  if (cartItems.length === 0) {
    itemsEl.innerHTML = '';
    emptyEl.classList.remove('hidden');
    footerEl.classList.add('hidden');
    return;
  }
  emptyEl.classList.add('hidden');
  footerEl.classList.remove('hidden');

  itemsEl.innerHTML = cartItems.map(item => `
    <div class="cart-item">
      <img src="${item.image}" alt="${item.name}" class="cart-item-img" />
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">৳${item.price}</div>
      </div>
      <div class="cart-item-qty">
        <button onclick="changeQty('${item.id}', -1)" class="qty-btn">−</button>
        <span class="qty-num">${item.qty}</span>
        <button onclick="changeQty('${item.id}', 1)" class="qty-btn">+</button>
      </div>
      <button onclick="removeFromCart('${item.id}')" class="remove-btn"><i class="fas fa-times"></i></button>
    </div>
  `).join('');

  subtotalEl.textContent = '৳' + cartSubtotal();
  totalEl.textContent = '৳' + cartTotal();

  if (appliedDiscount > 0) {
    discountRow.classList.remove('hidden');
    discountAmt.textContent = '-৳' + appliedDiscount;
    discountMsg.textContent = appliedCoupon ? `কুপন (${appliedCoupon})` : 'ছাড়';
  } else {
    discountRow.classList.add('hidden');
  }
  updateCartBadges();
}

/* ========== ADD TO CART ========== */
function addToCart(btn) {
  const id = btn.dataset.id;
  const name = btn.dataset.name;
  const price = parseInt(btn.dataset.price);
  const image = btn.dataset.image;

  const existing = cartItems.find(i => i.id === id);
  if (existing) {
    existing.qty++;
  } else {
    cartItems.push({ id, name, price, image, qty: 1 });
  }

  // Button feedback
  const original = btn.innerHTML;
  btn.classList.add('added');
  btn.innerHTML = '<i class="fas fa-check mr-1"></i>যোগ হয়েছে!';
  btn.disabled = true;
  setTimeout(() => {
    btn.classList.remove('added');
    btn.innerHTML = original;
    btn.disabled = false;
  }, 1800);

  renderCart();
  showToast(`"${name}" কার্টে যোগ হয়েছে! 🎉`);
}

function changeQty(id, delta) {
  const item = cartItems.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cartItems = cartItems.filter(i => i.id !== id);
  // Reset coupon if cart changes
  appliedCoupon = null;
  appliedDiscount = 0;
  if (document.getElementById('couponInput')) document.getElementById('couponInput').value = '';
  renderCart();
}

function removeFromCart(id) {
  cartItems = cartItems.filter(i => i.id !== id);
  appliedCoupon = null;
  appliedDiscount = 0;
  renderCart();
}

/* ========== OPEN / CLOSE CART ========== */
function openCart() {
  renderCart();
  document.getElementById('cartPanel').classList.add('open');
  document.getElementById('cartOverlay').classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeCart() {
  document.getElementById('cartPanel').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('show');
  document.body.style.overflow = '';
}

/* ========== COUPON ========== */
function applyCoupon() {
  const code = document.getElementById('couponInput').value.trim();
  if (!code) { showToast('কুপন কোড লিখুন'); return; }
  if (cartSubtotal() === 0) { showToast('কার্টে আইটেম যোগ করুন'); return; }

  fetch('/api/coupon', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, total: cartSubtotal() })
  })
  .then(r => r.json())
  .then(data => {
    if (data.success) {
      appliedCoupon = code.toUpperCase();
      appliedDiscount = data.discount;
      renderCart();
      showToast(data.message);
    } else {
      showToast('❌ ' + data.message);
    }
  })
  .catch(() => showToast('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন'));
}

/* ========== ORDER MODAL ========== */
function showOrderModal() {
  if (cartItems.length === 0) { showToast('কার্টে আইটেম যোগ করুন'); return; }
  closeCart();
  // Fill summary
  const summaryEl = document.getElementById('orderSummaryItems');
  summaryEl.innerHTML = cartItems.map(i => `
    <div style="display:flex;justify-content:space-between;font-size:0.85rem;padding:4px 0;color:rgba(255,255,255,0.65);">
      <span>${i.name} × ${i.qty}</span>
      <span>৳${i.price * i.qty}</span>
    </div>
  `).join('');
  if (appliedDiscount > 0) {
    summaryEl.innerHTML += `<div style="display:flex;justify-content:space-between;font-size:0.82rem;padding:4px 0;color:#4ade80;">
      <span>কুপন ছাড় (${appliedCoupon})</span><span>-৳${appliedDiscount}</span>
    </div>`;
  }
  document.getElementById('orderTotal').textContent = '৳' + cartTotal();
  document.getElementById('orderModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeOrderModal() {
  document.getElementById('orderModal').classList.add('hidden');
  document.body.style.overflow = '';
}

/* ========== PLACE ORDER ========== */
function placeOrder() {
  const name = document.getElementById('orderName').value.trim();
  const phone = document.getElementById('orderPhone').value.trim();
  const address = document.getElementById('orderAddress').value.trim();

  if (!name || !phone || !address) {
    showToast('⚠️ সকল তথ্য পূরণ করুন');
    return;
  }

  const btn = document.getElementById('placeOrderBtn');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i>প্রক্রিয়া হচ্ছে...';
  btn.disabled = true;

  const payload = {
    items: cartItems.map(i => ({ name: i.name, qty: i.qty, price: i.price })),
    total: cartTotal(),
    name, phone, address,
    coupon: appliedCoupon || '',
    discount: appliedDiscount
  };

  fetch('/api/order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  .then(r => r.json())
  .then(data => {
    btn.innerHTML = '<i class="fas fa-check mr-1"></i>অর্ডার নিশ্চিত করুন';
    btn.disabled = false;
    if (data.success) {
      closeOrderModal();
      // Reset cart
      cartItems = [];
      appliedCoupon = null;
      appliedDiscount = 0;
      updateCartBadges();
      // Show success
      document.getElementById('successOrderId').textContent = data.order_id;
      document.getElementById('successModal').classList.remove('hidden');
      document.getElementById('orderName').value = '';
      document.getElementById('orderPhone').value = '';
      document.getElementById('orderAddress').value = '';
    } else {
      showToast('❌ অর্ডার ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
    }
  })
  .catch(() => {
    btn.innerHTML = '<i class="fas fa-check mr-1"></i>অর্ডার নিশ্চিত করুন';
    btn.disabled = false;
    showToast('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন');
  });
}

function closeSuccessModal() {
  document.getElementById('successModal').classList.add('hidden');
  document.body.style.overflow = '';
}

/* ========== TOAST ========== */
function showToast(msg) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  if (!toast || !toastMsg) return;
  toastMsg.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('show'), 50);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.classList.add('hidden'), 400);
  }, 3000);
}

/* ========== COUNTDOWN TIMER ========== */
function updateCountdown() {
  const now = new Date();
  const midnight = new Date();
  midnight.setHours(23, 59, 59, 999);
  const diff = midnight - now;
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  const tobn = n => n.toString().split('').map(d => '০১২৩৪৫৬৭৮৯'[+d]).join('');
  const hoursEl = document.getElementById('hours');
  const minsEl = document.getElementById('minutes');
  const secsEl = document.getElementById('seconds');
  if (hoursEl) hoursEl.textContent = tobn(String(h).padStart(2, '0'));
  if (minsEl) minsEl.textContent = tobn(String(m).padStart(2, '0'));
  if (secsEl) secsEl.textContent = tobn(String(s).padStart(2, '0'));
}
updateCountdown();
setInterval(updateCountdown, 1000);

/* ========== REVIEWS SLIDER ========== */
const track = document.getElementById('reviewsTrack');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const dotsContainer = document.getElementById('sliderDots');

if (track) {
  const cards = track.querySelectorAll('.review-card');
  let current = 0;
  let autoSlideInterval;

  function getVisible() { return window.innerWidth < 900 ? 1 : 3; }
  function getTotalSlides() { return Math.ceil(cards.length / getVisible()); }

  function buildDots() {
    dotsContainer.innerHTML = '';
    for (let i = 0; i < getTotalSlides(); i++) {
      const dot = document.createElement('div');
      dot.className = 'dot' + (i === 0 ? ' active' : '');
      dot.addEventListener('click', () => goTo(i));
      dotsContainer.appendChild(dot);
    }
  }

  function updateDots() {
    dotsContainer.querySelectorAll('.dot').forEach((d, i) => {
      d.classList.toggle('active', i === current);
    });
  }

  function goTo(index) {
    const total = getTotalSlides();
    current = (index + total) % total;
    const visible = getVisible();
    track.style.transform = `translateX(-${current * 100}%)`;
    updateDots();
  }

  function setupCards() {
    const vis = getVisible();
    cards.forEach(c => {
      c.style.flex = `0 0 calc(${100 / vis}% - ${(vis - 1) * 1.5 / vis}rem)`;
    });
    buildDots();
    goTo(0);
  }

  function startAuto() { autoSlideInterval = setInterval(() => goTo(current + 1), 4500); }
  function stopAuto() { clearInterval(autoSlideInterval); }

  if (prevBtn) prevBtn.addEventListener('click', () => { stopAuto(); goTo(current - 1); startAuto(); });
  if (nextBtn) nextBtn.addEventListener('click', () => { stopAuto(); goTo(current + 1); startAuto(); });
  track.addEventListener('mouseenter', stopAuto);
  track.addEventListener('mouseleave', startAuto);

  let touchStartX = 0;
  track.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) goTo(diff > 0 ? current + 1 : current - 1);
  }, { passive: true });

  window.addEventListener('resize', setupCards);
  setupCards();
  startAuto();
}

/* ========== CONTACT FORM ========== */
function submitForm(e) {
  e.preventDefault();
  const btn = e.target.querySelector('.form-submit-btn');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>পাঠানো হচ্ছে...';
  btn.disabled = true;
  setTimeout(() => {
    btn.innerHTML = '<i class="fas fa-check mr-2"></i>বার্তা পাঠানো হয়েছে!';
    showToast('আপনার বার্তা সফলভাবে পাঠানো হয়েছে! ধন্যবাদ। ✅');
    e.target.reset();
    setTimeout(() => {
      btn.innerHTML = '<i class="fas fa-paper-plane mr-2"></i>বার্তা পাঠান';
      btn.disabled = false;
    }, 3000);
  }, 1500);
}

/* ========== HERO PARTICLES ========== */
(function createParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('div');
    const size = Math.random() * 4 + 2;
    p.style.cssText = `position:absolute;width:${size}px;height:${size}px;background:rgba(255,107,0,${Math.random()*0.4+0.1});border-radius:50%;left:${Math.random()*100}%;top:${Math.random()*100}%;animation:particleFloat ${Math.random()*8+6}s ease-in-out infinite;animation-delay:${Math.random()*4}s;`;
    container.appendChild(p);
  }
})();

const ps = document.createElement('style');
ps.textContent = `
  @keyframes particleFloat {
    0%,100% { transform: translateY(0) rotate(0deg); opacity: 0.6; }
    33% { transform: translateY(-30px) rotate(120deg); opacity: 1; }
    66% { transform: translateY(-15px) rotate(240deg); opacity: 0.4; }
  }
`;
document.head.appendChild(ps);

/* ========== ACTIVE NAV LINK ON SCROLL ========== */
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-link');

window.addEventListener('scroll', () => {
  let cur = '';
  sections.forEach(section => {
    if (window.scrollY >= section.offsetTop - 120) cur = section.getAttribute('id');
  });
  navLinks.forEach(link => {
    link.classList.remove('active-nav');
    if (link.getAttribute('href') === '#' + cur) link.classList.add('active-nav');
  });
});
