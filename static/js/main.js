// ─── CART STATE ──────────────────────────────────────────────────────────────
let cart = JSON.parse(localStorage.getItem('fc_cart') || '[]');
let couponState = { code: '', discount: 0, label: '' };
let modalStep = 1;
let locationData = { lat: '', lng: '' };
let placedOrderId = '';

// ─── CART ─────────────────────────────────────────────────────────────────────
function addToCartBtn(btn) {
  const { id, name, price, image } = btn.dataset;
  addToCart(id, name, parseFloat(price), image);
  btn.classList.add('added');
  btn.innerHTML = '<i class="fas fa-check mr-1"></i>যোগ হয়েছে';
  setTimeout(() => {
    btn.classList.remove('added');
    btn.innerHTML = '<i class="fas fa-plus mr-1"></i>কার্টে যোগ';
  }, 1800);
}

function addToCart(id, name, price, image) {
  const existing = cart.find(i => i.id === id);
  if (existing) { existing.qty += 1; }
  else { cart.push({ id, name, price, image, qty: 1 }); }
  saveCart();
  renderCart();
  openCart();
  showToast(name + ' কার্টে যোগ হয়েছে', 'check');
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}

function updateQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) { removeFromCart(id); return; }
  saveCart();
  renderCart();
}

function getCartSubtotal() { return cart.reduce((s, i) => s + i.price * i.qty, 0); }
function getCartTotal() { return Math.max(0, getCartSubtotal() - couponState.discount); }
function getCartCount() { return cart.reduce((s, i) => s + i.qty, 0); }
function saveCart() { localStorage.setItem('fc_cart', JSON.stringify(cart)); }

function renderCart() {
  const count = getCartCount();
  const badge = document.getElementById('cartBadge');
  const countEl = document.getElementById('cartCount');
  if (badge) { badge.textContent = count; badge.classList.toggle('hidden', count === 0); }
  if (countEl) countEl.textContent = count;

  const list = document.getElementById('cartItemsList');
  const empty = document.getElementById('cartEmpty');
  const footer = document.getElementById('cartFooter');
  if (!list) return;

  Array.from(list.children).forEach(c => { if (c.id !== 'cartEmpty') c.remove(); });

  if (cart.length === 0) {
    if (empty) empty.style.display = 'flex';
    if (footer) footer.style.display = 'none';
    return;
  }
  if (empty) empty.style.display = 'none';
  if (footer) footer.style.display = 'block';

  cart.forEach(item => {
    const el = document.createElement('div');
    el.className = 'cart-item';
    el.innerHTML =
      '<img class="cart-item-img" src="' + item.image + '" alt="' + item.name + '" />' +
      '<div class="cart-item-info">' +
        '<div class="cart-item-name">' + item.name + '</div>' +
        '<div class="cart-item-price">৳' + item.price + '</div>' +
      '</div>' +
      '<div class="cart-item-qty">' +
        '<button class="qty-btn" onclick="updateQty(\'' + item.id + '\',-1)">−</button>' +
        '<span class="qty-num">' + item.qty + '</span>' +
        '<button class="qty-btn" onclick="updateQty(\'' + item.id + '\',1)">+</button>' +
      '</div>' +
      '<button class="remove-btn" onclick="removeFromCart(\'' + item.id + '\')"><i class="fas fa-trash-alt"></i></button>';
    list.appendChild(el);
  });

  const sub = getCartSubtotal();
  const total = getCartTotal();
  const subEl = document.getElementById('cartSubtotal');
  const totalEl = document.getElementById('cartTotal');
  const discRow = document.getElementById('discountRow');
  const discAmt = document.getElementById('discountAmt');
  if (subEl) subEl.textContent = '৳' + sub;
  if (totalEl) totalEl.textContent = '৳' + total;
  if (discRow && couponState.discount > 0) {
    discRow.classList.remove('hidden');
    if (discAmt) discAmt.textContent = '-৳' + couponState.discount;
  } else if (discRow) { discRow.classList.add('hidden'); }
}

function openCart() {
  document.getElementById('cartPanel').classList.add('open');
  document.getElementById('cartOverlay').classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  document.getElementById('cartPanel').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('show');
  document.body.style.overflow = '';
}

// ─── COUPON ───────────────────────────────────────────────────────────────────
async function applyCoupon() {
  const code = (document.getElementById('couponInput').value || '').trim().toUpperCase();
  if (!code) { showToast('কুপন কোড লিখুন', 'exclamation-circle', true); return; }
  const sub = getCartSubtotal();
  if (sub === 0) { showToast('প্রথমে কার্টে আইটেম যোগ করুন', 'exclamation-circle', true); return; }
  try {
    const res = await fetch('/api/coupon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code, total: sub })
    });
    const data = await res.json();
    if (data.success) {
      couponState = { code: data.code, discount: data.discount, label: data.message };
      renderCart();
      showToast(data.message, 'tag');
    } else {
      couponState = { code: '', discount: 0, label: '' };
      renderCart();
      showToast(data.message, 'exclamation-circle', true);
    }
  } catch (e) { showToast('সার্ভার ত্রুটি', 'exclamation-circle', true); }
}

// ─── CHECKOUT ─────────────────────────────────────────────────────────────────
function startCheckout() {
  if (cart.length === 0) { showToast('কার্টে কিছু নেই', 'exclamation-circle', true); return; }
  if (!window.USER) {
    sessionStorage.setItem('fc_cart_saved', JSON.stringify(cart));
    window.location.href = '/login';
    return;
  }
  closeCart();
  openOrderModal();
}

// ─── ORDER MODAL ──────────────────────────────────────────────────────────────
function openOrderModal() {
  modalStep = 1;
  if (window.USER) {
    var nameEl = document.getElementById('orderName');
    var phoneEl = document.getElementById('orderPhone');
    if (nameEl && !nameEl.value) nameEl.value = window.USER.name || '';
    if (phoneEl && !phoneEl.value) phoneEl.value = window.USER.phone || '';
  }
  var bkashNum = document.getElementById('bkashMerchantNum');
  if (bkashNum) bkashNum.textContent = window.BKASH || '01712-345678';
  updateModalUI();
  document.getElementById('orderModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeOrderModal() {
  if (modalStep === 3) {
    document.getElementById('orderModal').classList.add('hidden');
    document.body.style.overflow = '';
    return;
  }
  if (confirm('অর্ডার বাতিল করবেন?')) {
    document.getElementById('orderModal').classList.add('hidden');
    document.body.style.overflow = '';
  }
}

function updateModalUI() {
  [1, 2, 3].forEach(function(s) {
    var body = document.getElementById('orderStep' + s);
    var sc = document.getElementById('sc' + s);
    var sl = document.getElementById('sl' + s);
    if (body) body.classList.toggle('hidden', s !== modalStep);
    if (sc) {
      sc.className = 'step-circle';
      if (s < modalStep) sc.classList.add('done');
      else if (s === modalStep) sc.classList.add('active');
    }
    if (sl) {
      sl.className = 'step-label';
      if (s === modalStep) sl.classList.add('active');
    }
  });
  var con1 = document.getElementById('con1');
  var con2 = document.getElementById('con2');
  if (con1) con1.className = 'step-connector' + (modalStep > 1 ? ' done' : '');
  if (con2) con2.className = 'step-connector' + (modalStep > 2 ? ' done' : '');

  var titles = { 1: 'ডেলিভারি তথ্য', 2: 'bKash পেমেন্ট', 3: 'অর্ডার সম্পন্ন!' };
  var titleEl = document.getElementById('modalTitle');
  if (titleEl) titleEl.textContent = titles[modalStep];

  var backBtn = document.getElementById('modalBackBtn');
  var nextBtn = document.getElementById('modalNextBtn');
  var footer = document.getElementById('modalFooter');
  if (footer) footer.style.display = modalStep === 3 ? 'none' : 'flex';
  if (backBtn) backBtn.classList.toggle('hidden', modalStep === 1);
  if (nextBtn) {
    nextBtn.innerHTML = modalStep === 2
      ? '<i class="fas fa-check mr-1"></i>অর্ডার দিন'
      : 'পরবর্তী <i class="fas fa-chevron-right ml-1"></i>';
  }
  if (modalStep === 2) {
    var amtEl = document.getElementById('bkashAmountText');
    if (amtEl) amtEl.textContent = '৳' + getCartTotal();
    renderOrderSummary();
  }
}

function renderOrderSummary() {
  var container = document.getElementById('orderSummaryItems');
  var totalEl = document.getElementById('orderSummaryTotal');
  if (!container) return;
  container.innerHTML = cart.map(function(i) {
    return '<div class="order-summary-item"><span>' + i.name + ' × ' + i.qty + '</span><span>৳' + (i.price * i.qty) + '</span></div>';
  }).join('');
  if (couponState.discount > 0) {
    container.innerHTML += '<div class="order-summary-item"><span style="color:#16a34a;">কুপন (' + couponState.code + ')</span><span style="color:#16a34a;">-৳' + couponState.discount + '</span></div>';
  }
  if (totalEl) totalEl.textContent = '৳' + getCartTotal();
}

function nextStep() {
  if (modalStep === 1) {
    var name = (document.getElementById('orderName').value || '').trim();
    var phone = (document.getElementById('orderPhone').value || '').trim();
    var addr = (document.getElementById('orderAddress').value || '').trim();
    if (!name) { showToast('নাম দিন', 'exclamation-circle', true); document.getElementById('orderName').focus(); return; }
    if (!phone) { showToast('ফোন নম্বর দিন', 'exclamation-circle', true); document.getElementById('orderPhone').focus(); return; }
    if (!addr) { showToast('ঠিকানা দিন', 'exclamation-circle', true); document.getElementById('orderAddress').focus(); return; }
    modalStep = 2;
    updateModalUI();
  } else if (modalStep === 2) {
    placeOrder();
  }
}

function prevStep() {
  if (modalStep > 1) { modalStep--; updateModalUI(); }
}

// ─── PLACE ORDER ──────────────────────────────────────────────────────────────
async function placeOrder() {
  var bkashNum = (document.getElementById('bkashNumber').value || '').trim();
  var txid = (document.getElementById('bkashTxid').value || '').trim().toUpperCase();
  if (!bkashNum) { showToast('আপনার bKash নম্বর দিন', 'exclamation-circle', true); return; }
  if (!txid) { showToast('লেনদেন আইডি (TxID) দিন', 'exclamation-circle', true); return; }

  var nextBtn = document.getElementById('modalNextBtn');
  if (nextBtn) { nextBtn.disabled = true; nextBtn.textContent = 'অপেক্ষা করুন...'; }

  var payload = {
    name: document.getElementById('orderName').value.trim(),
    phone: document.getElementById('orderPhone').value.trim(),
    address: document.getElementById('orderAddress').value.trim(),
    note: (document.getElementById('orderNote') ? document.getElementById('orderNote').value : ''),
    lat: locationData.lat,
    lng: locationData.lng,
    items: cart.map(function(i) { return { id: i.id, name: i.name, price: i.price, qty: i.qty }; }),
    subtotal: getCartSubtotal(),
    discount: couponState.discount,
    total: getCartTotal(),
    coupon: couponState.code,
    bkash_number: bkashNum,
    bkash_txid: txid
  };

  try {
    var res = await fetch('/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    var data = await res.json();
    if (data.require_login) { window.location.href = '/login'; return; }
    if (data.success) {
      cart = []; couponState = { code: '', discount: 0, label: '' };
      saveCart(); renderCart();
      window.location.href = '/order/' + data.order_id;
    } else {
      showToast(data.message || 'অর্ডার ব্যর্থ হয়েছে', 'exclamation-circle', true);
    }
  } catch (e) {
    showToast('সার্ভার ত্রুটি। আবার চেষ্টা করুন।', 'exclamation-circle', true);
  } finally {
    if (nextBtn) { nextBtn.disabled = false; nextBtn.innerHTML = '<i class="fas fa-check mr-1"></i>অর্ডার দিন'; }
  }
}

// ─── LOCATION ─────────────────────────────────────────────────────────────────
function detectLocation() {
  var btn = document.querySelector('.location-detect-btn');
  if (!navigator.geolocation) { showToast('এই ব্রাউজারে অবস্থান সমর্থিত নয়', 'exclamation-circle', true); return; }
  if (btn) { btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i>'; btn.disabled = true; }
  navigator.geolocation.getCurrentPosition(
    async function(pos) {
      var lat = pos.coords.latitude;
      var lng = pos.coords.longitude;
      locationData = { lat: lat, lng: lng };
      updateOrderMap(lat, lng);
      try {
        var r = await fetch('https://nominatim.openstreetmap.org/reverse?lat=' + lat + '&lon=' + lng + '&format=json');
        var d = await r.json();
        var parts = [d.address && d.address.road, d.address && d.address.suburb, d.address && (d.address.city_district || d.address.city || d.address.town)].filter(Boolean);
        var addr = parts.join(', ') || (lat.toFixed(4) + ', ' + lng.toFixed(4));
        var addrEl = document.getElementById('orderAddress');
        if (addrEl) addrEl.value = addr;
        showToast('অবস্থান পাওয়া গেছে', 'location-arrow');
      } catch (e) {
        showToast('অবস্থান পাওয়া গেছে', 'location-arrow');
      } finally {
        if (btn) { btn.innerHTML = '<i class="fas fa-location-arrow"></i>অবস্থান'; btn.disabled = false; }
      }
    },
    function(err) {
      if (btn) { btn.innerHTML = '<i class="fas fa-location-arrow"></i>অবস্থান'; btn.disabled = false; }
      showToast('অবস্থান অ্যাক্সেস দেওয়া হয়নি', 'exclamation-circle', true);
    },
    { timeout: 10000 }
  );
}

var locationTimer = null;
function onAddressInput(val) {
  var sug = document.getElementById('locationSuggestions');
  clearTimeout(locationTimer);
  if (!sug) return;
  if (val.length < 3) { sug.classList.add('hidden'); return; }
  locationTimer = setTimeout(async function() {
    try {
      var r = await fetch('https://nominatim.openstreetmap.org/search?q=' + encodeURIComponent(val + ' Bangladesh') + '&format=json&limit=5&countrycodes=bd');
      var results = await r.json();
      if (!results.length) { sug.classList.add('hidden'); return; }
      sug.innerHTML = results.map(function(p) {
        var safeAddr = p.display_name.replace(/'/g, '&apos;');
        return '<div class="location-suggestion" onclick="selectLocation(\'' + safeAddr.replace(/\\/g,'') + '\',\'' + p.lat + '\',\'' + p.lon + '\')">' +
          '<i class="fas fa-map-marker-alt"></i><span>' + p.display_name + '</span></div>';
      }).join('');
      sug.classList.remove('hidden');
    } catch (e) { sug.classList.add('hidden'); }
  }, 600);
}

function selectLocation(name, lat, lng) {
  var addrEl = document.getElementById('orderAddress');
  if (addrEl) addrEl.value = name;
  locationData = { lat: lat, lng: lng };
  var sug = document.getElementById('locationSuggestions');
  if (sug) sug.classList.add('hidden');
  updateOrderMap(lat, lng);
}

// ─── ORDER MAP (Leaflet / OpenStreetMap — no API key needed) ──────────────────
var orderMap = null;
var orderMarker = null;

function initOrderMap() {
  var mapEl = document.getElementById('locationMapEl');
  if (!mapEl || typeof L === 'undefined') return;
  if (orderMap) { orderMap.invalidateSize(); return; }
  orderMap = L.map('locationMapEl', { zoomControl: true, scrollWheelZoom: false })
    .setView([23.8103, 90.4125], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(orderMap);
  if (locationData && locationData.lat) {
    updateOrderMap(locationData.lat, locationData.lng);
  }
}

function updateOrderMap(lat, lng) {
  if (typeof L === 'undefined') return;
  var fLat = parseFloat(lat); var fLng = parseFloat(lng);
  if (!fLat || !fLng) return;
  if (!orderMap) { initOrderMap(); }
  if (!orderMap) return;
  var latlng = [fLat, fLng];
  var customIcon = L.divIcon({
    html: '<div style="background:linear-gradient(135deg,#ff6b00,#ff3d00);width:34px;height:34px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 4px 14px rgba(255,107,0,0.6);"></div>',
    iconSize: [34,34], iconAnchor: [17,34], className: ''
  });
  if (orderMarker) {
    orderMarker.setLatLng(latlng);
  } else {
    orderMarker = L.marker(latlng, { draggable: true, icon: customIcon }).addTo(orderMap);
    orderMarker.on('dragend', function(e) {
      var pos = e.target.getLatLng();
      locationData = { lat: pos.lat, lng: pos.lng };
      fetch('https://nominatim.openstreetmap.org/reverse?lat=' + pos.lat + '&lon=' + pos.lng + '&format=json')
        .then(function(r) { return r.json(); })
        .then(function(d) {
          var parts = [d.address && d.address.road, d.address && d.address.suburb,
            d.address && (d.address.city_district || d.address.city || d.address.town)].filter(Boolean);
          var addr = parts.join(', ') || (pos.lat.toFixed(5) + ', ' + pos.lng.toFixed(5));
          var addrEl = document.getElementById('orderAddress');
          if (addrEl) addrEl.value = addr;
          showToast('অবস্থান আপডেট হয়েছে', 'map-marker-alt');
        }).catch(function() {});
    });
  }
  orderMap.flyTo(latlng, 15, { animate: true, duration: 1.0 });
}

// ─── CATEGORY FILTER ─────────────────────────────────────────────────────────
function filterCategory(cat, btn) {
  document.querySelectorAll('.tab-btn').forEach(function(b) { b.classList.remove('active'); });
  if (btn) btn.classList.add('active');
  document.querySelectorAll('#productsGrid .food-card').forEach(function(card) {
    card.style.display = (cat === 'all' || card.dataset.cat === cat) ? '' : 'none';
  });
}

// ─── REVIEWS SLIDER ───────────────────────────────────────────────────────────
var sliderIdx = 0;
var totalSlides = 0;
var autoSlide = null;

function initSlider() {
  var track = document.getElementById('reviewsTrack');
  var dotsEl = document.getElementById('sliderDots');
  if (!track) return;
  var cards = track.querySelectorAll('.review-card');
  totalSlides = cards.length;
  if (!dotsEl || totalSlides === 0) return;
  var dotsHtml = '';
  for (var i = 0; i < totalSlides; i++) {
    dotsHtml += '<div class="dot' + (i === 0 ? ' active' : '') + '" onclick="goToSlide(' + i + ')"></div>';
  }
  dotsEl.innerHTML = dotsHtml;
  startAutoSlide();
}

function goToSlide(idx) {
  sliderIdx = (idx + totalSlides) % totalSlides;
  var track = document.getElementById('reviewsTrack');
  if (!track) return;
  var card = track.querySelector('.review-card');
  var cardW = card ? card.offsetWidth : 0;
  var gap = 22;
  var offset = sliderIdx * (cardW + gap);
  track.style.transform = 'translateX(-' + offset + 'px)';
  document.querySelectorAll('.slider-dots .dot').forEach(function(d, i) {
    d.classList.toggle('active', i === sliderIdx);
  });
}

function nextSlide() { clearAutoSlide(); goToSlide(sliderIdx + 1); startAutoSlide(); }
function prevSlide() { clearAutoSlide(); goToSlide(sliderIdx - 1); startAutoSlide(); }
function startAutoSlide() { clearAutoSlide(); autoSlide = setInterval(nextSlide, 4500); }
function clearAutoSlide() { if (autoSlide) { clearInterval(autoSlide); autoSlide = null; } }

// ─── NAVBAR ───────────────────────────────────────────────────────────────────
function initNavbarScroll() {
  var nav = document.getElementById('navbar');
  if (!nav) return;
  window.addEventListener('scroll', function() {
    nav.classList.toggle('scrolled', window.scrollY > 60);
  });
}

// ─── SCROLL PROGRESS ─────────────────────────────────────────────────────────
function initScrollProgress() {
  var bar = document.getElementById('scrollProgress');
  if (!bar) return;
  window.addEventListener('scroll', function() {
    var scrolled = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100;
    bar.style.width = scrolled + '%';
  });
}

// ─── REVEAL ───────────────────────────────────────────────────────────────────
function initReveal() {
  var els = document.querySelectorAll('.reveal');
  if (!window.IntersectionObserver) { els.forEach(function(el) { el.classList.add('visible'); }); return; }
  var obs = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.1 });
  els.forEach(function(el) { obs.observe(el); });
}

// ─── COUNTDOWN ────────────────────────────────────────────────────────────────
function initCountdown() {
  var end = new Date(); end.setHours(23, 59, 59, 0);
  function pad(n) { return String(n).padStart(2, '0'); }
  function update() {
    var diff = Math.max(0, end - new Date());
    var h = Math.floor(diff / 3600000);
    var m = Math.floor((diff % 3600000) / 60000);
    var s = Math.floor((diff % 60000) / 1000);
    var hEl = document.getElementById('cdH'); if (hEl) hEl.textContent = pad(h);
    var mEl = document.getElementById('cdM'); if (mEl) mEl.textContent = pad(m);
    var sEl = document.getElementById('cdS'); if (sEl) sEl.textContent = pad(s);
  }
  update(); setInterval(update, 1000);
}

// ─── MOBILE MENU ──────────────────────────────────────────────────────────────
function toggleMobile() {
  var menu = document.getElementById('mobileMenu');
  var btn = document.getElementById('hamburger');
  if (!menu) return;
  var isOpen = !menu.classList.contains('hidden');
  menu.classList.toggle('hidden', isOpen);
  if (btn) btn.classList.toggle('open', !isOpen);
}
function closeMobile() {
  var menu = document.getElementById('mobileMenu');
  var btn = document.getElementById('hamburger');
  if (menu) menu.classList.add('hidden');
  if (btn) btn.classList.remove('open');
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
var toastTimer = null;
function showToast(msg, icon, isError) {
  icon = icon || 'check'; isError = isError || false;
  var t = document.getElementById('toast');
  if (!t) return;
  t.innerHTML = '<i class="fas fa-' + icon + '" style="color:' + (isError ? '#ef4444' : '#22c55e') + ';margin-right:8px;"></i>' + msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function() { t.classList.remove('show'); }, 3000);
}

// ─── LOADER ───────────────────────────────────────────────────────────────────
function hideLoader() {
  var l = document.getElementById('loader');
  if (l) l.classList.add('hidden');
}

// ─── INIT ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function() {
  renderCart();
  initSlider();
  initReveal();
  initScrollProgress();
  initNavbarScroll();
  initCountdown();

  // Restore cart saved before login redirect
  var saved = sessionStorage.getItem('fc_cart_saved');
  if (saved) {
    try {
      var s = JSON.parse(saved);
      if (s && s.length) { cart = s; saveCart(); renderCart(); }
    } catch (e) {}
    sessionStorage.removeItem('fc_cart_saved');
  }

  // Close location suggestions when clicking outside
  document.addEventListener('click', function(e) {
    var sug = document.getElementById('locationSuggestions');
    if (sug && !sug.contains(e.target) && e.target.id !== 'orderAddress') {
      sug.classList.add('hidden');
    }
  });

  setTimeout(hideLoader, 1800);
});
