/* =============================================
   RANDHONSHALA - Main JavaScript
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

menuBtn.addEventListener('click', () => {
  mobileMenu.classList.toggle('hidden');
  menuBtn.classList.toggle('open');
});

document.querySelectorAll('.mobile-nav-link, .mobile-menu .nav-cta-btn').forEach(link => {
  link.addEventListener('click', () => {
    mobileMenu.classList.add('hidden');
    menuBtn.classList.remove('open');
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
const revealElements = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      setTimeout(() => {
        entry.target.classList.add('visible');
      }, i * 80);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });

revealElements.forEach(el => revealObserver.observe(el));

/* ========== MENU CATEGORY TABS ========== */
const tabBtns = document.querySelectorAll('.tab-btn');
const foodCards = document.querySelectorAll('#foodGrid .food-card');

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const cat = btn.dataset.cat;
    foodCards.forEach(card => {
      if (cat === 'all' || card.dataset.cat === cat) {
        card.style.display = 'block';
        card.style.animation = 'fadeInUp 0.5s ease forwards';
      } else {
        card.style.display = 'none';
      }
    });
  });
});

/* ========== CART ========== */
let cartCount = 0;

function addToCart(btn, itemName) {
  cartCount++;
  const cartBadge = document.getElementById('cartBadge');
  const cartCountEl = document.getElementById('cartCount');

  cartCountEl.textContent = cartCount;
  cartBadge.classList.remove('hidden');

  // Button animation
  const original = btn.innerHTML;
  btn.classList.add('added');
  btn.innerHTML = '<i class="fas fa-check mr-1"></i>যোগ হয়েছে!';
  btn.disabled = true;

  setTimeout(() => {
    btn.classList.remove('added');
    btn.innerHTML = original;
    btn.disabled = false;
  }, 1800);

  showToast(`"${itemName}" কার্টে যোগ হয়েছে! 🎉`);
}

/* ========== TOAST ========== */
function showToast(msg) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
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

  function getVisible() {
    return window.innerWidth < 900 ? 1 : 3;
  }

  function getTotalSlides() {
    return Math.ceil(cards.length / getVisible());
  }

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
    const pct = (100 / visible) * visible;
    const cardWidth = 100 / visible;
    track.style.transform = `translateX(-${current * pct}%)`;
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

  function startAuto() {
    autoSlideInterval = setInterval(() => goTo(current + 1), 4500);
  }
  function stopAuto() {
    clearInterval(autoSlideInterval);
  }

  prevBtn.addEventListener('click', () => { stopAuto(); goTo(current - 1); startAuto(); });
  nextBtn.addEventListener('click', () => { stopAuto(); goTo(current + 1); startAuto(); });
  track.addEventListener('mouseenter', stopAuto);
  track.addEventListener('mouseleave', startAuto);

  // Touch swipe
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
    p.style.cssText = `
      position: absolute;
      width: ${size}px; height: ${size}px;
      background: rgba(255,107,0,${Math.random() * 0.4 + 0.1});
      border-radius: 50%;
      left: ${Math.random() * 100}%;
      top: ${Math.random() * 100}%;
      animation: particleFloat ${Math.random() * 8 + 6}s ease-in-out infinite;
      animation-delay: ${Math.random() * 4}s;
    `;
    container.appendChild(p);
  }
})();

// Add particle animation keyframes dynamically
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes particleFloat {
    0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.6; }
    33% { transform: translateY(-30px) rotate(120deg); opacity: 1; }
    66% { transform: translateY(-15px) rotate(240deg); opacity: 0.4; }
  }
`;
document.head.appendChild(styleSheet);

/* ========== ACTIVE NAV LINK ON SCROLL ========== */
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-link');

window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(section => {
    if (window.scrollY >= section.offsetTop - 120) {
      current = section.getAttribute('id');
    }
  });
  navLinks.forEach(link => {
    link.classList.remove('active-nav');
    if (link.getAttribute('href') === '#' + current) {
      link.classList.add('active-nav');
    }
  });
});
