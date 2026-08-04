/**
 * IRAHNI DECORS — FIRESTORE DYNAMIC PRODUCT LOADER
 * Fetches product catalog from Firestore database and renders into DOM.
 * Fallback to static sample collection if database is unconfigured.
 */

import { db, collection, getDocs, onSnapshot } from './firebase.js';

// Fallback Sample Products (Used if Firestore collection is empty or credentials pending)
const fallbackProducts = [
  {
    id: "spitfire-1944",
    category: "propeller",
    name: "The Spitfire Aero 1944",
    badge: "Edition 1 of 12",
    description: "Polished 1944 Duralumin aircraft propeller blade mounted on a premium smoked oak & brushed copper pedestal.",
    price: 2850,
    imageUrl: "images/hero_propeller.png",
    images: [
      { url: "images/hero_propeller.png", label: "Front View" },
      { url: "images/hero_propeller.png", label: "Back View" },
      { url: "images/hero_propeller.png", label: "Side View" },
      { url: "images/hero_propeller.png", label: "Top View" },
      { url: "images/hero_propeller.png", label: "Detail View" }
    ]
  },
  {
    id: "turbine-horizon",
    category: "lamp",
    name: "The Horizon Walnut Floor Lamp",
    badge: "Edition 3 of 8",
    description: "Artisan floor lamp crafted from premium solid walnut with a matte black steel column and ambient warm light diffuser.",
    price: 3400,
    imageUrl: "images/hero1.jpg",
    images: [
      { url: "images/hero1.jpg", label: "Front View" },
      { url: "images/hero1.jpg", label: "Back View" },
      { url: "images/hero1.jpg", label: "Side View" },
      { url: "images/hero1.jpg", label: "Top View" },
      { url: "images/hero1.jpg", label: "Detail View" }
    ]
  },
  {
    id: "boeing-b17",
    category: "propeller",
    name: "The Boeing B-17 Vintage Desk Unit",
    badge: "Edition 5 of 15",
    description: "Authentic vintage 3-blade aircraft propeller tip segment mounted on a hand-finished solid walnut display pedestal.",
    price: 2200,
    imageUrl: "images/hero_propeller.png",
    images: [
      { url: "images/hero_propeller.png", label: "Front View" },
      { url: "images/hero_propeller.png", label: "Back View" },
      { url: "images/hero_propeller.png", label: "Side View" },
      { url: "images/hero_propeller.png", label: "Top View" },
      { url: "images/hero_propeller.png", label: "Detail View" }
    ]
  },
  {
    id: "phantom-exhaust",
    category: "lamp",
    name: "The Aura Walnut Ring Lamp",
    badge: "Edition 2 of 5",
    description: "Modern geometric ring lamp featuring a premium wood body with an inner ambient glow ring and wireless touch dimming.",
    price: 4100,
    imageUrl: "images/hero_lamp.png",
    images: [
      { url: "images/hero_lamp.png", label: "Front View" },
      { url: "images/hero_lamp.png", label: "Back View" },
      { url: "images/hero_lamp.png", label: "Side View" },
      { url: "images/hero_lamp.png", label: "Top View" },
      { url: "images/hero_lamp.png", label: "Detail View" }
    ]
  },
  {
    id: "altimeter-desk",
    category: "lamp",
    name: "The Cylinder Walnut Desk Lamp",
    badge: "Edition 8 of 20",
    description: "Minimalist cylindrical desk lamp crafted from solid hardwood with integrated soft ambient illumination.",
    price: 1650,
    imageUrl: "images/hero_lamp.png",
    images: [
      { url: "images/hero_lamp.png", label: "Front View" },
      { url: "images/hero_lamp.png", label: "Back View" },
      { url: "images/hero_lamp.png", label: "Side View" },
      { url: "images/hero_lamp.png", label: "Top View" },
      { url: "images/hero_lamp.png", label: "Detail View" }
    ]
  },
  {
    id: "concorde-monolith",
    category: "propeller",
    name: "The Concorde Monolith Sculpture",
    badge: "Bespoke 1 of 3",
    description: "Vertical mirror-finished vintage aircraft propeller blade display sculpture. Landmark focal piece for premium interiors.",
    price: 5200,
    imageUrl: "images/hero_propeller.png",
    images: [
      { url: "images/hero_propeller.png", label: "Front View" },
      { url: "images/hero_propeller.png", label: "Back View" },
      { url: "images/hero_propeller.png", label: "Side View" },
      { url: "images/hero_propeller.png", label: "Top View" },
      { url: "images/hero_propeller.png", label: "Detail View" }
    ]
  }
];

let allProducts = [...fallbackProducts];
let currentFilter = 'all';

// Gallery State
const galleryData = new WeakMap();   // .gallery-stage DOM node → images[]
const productGalleryMap = new Map(); // productId (string) → images[]
let galleriesInitialized = false;
let zoomActiveStage = null;          // the .gallery-stage currently open in zoom

// Initialize Product Fetching on DOM Load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

function initApp() {
  const savedCategory = sessionStorage.getItem('irahni_category');
  if (savedCategory === 'lamp' || savedCategory === 'propeller') {
    currentFilter = savedCategory;
  }
  fetchProductsFromFirestore();
  initFilterButtons();
  updateGeneralContactLinks();
  initCustomDesignForm();
}

// Listen for dynamic category switcher events
document.addEventListener('categoryFilterChanged', () => {
  const savedCategory = sessionStorage.getItem('irahni_category');
  currentFilter = savedCategory || 'all';

  sessionStorage.removeItem('irahni_selected_product_name');
  sessionStorage.removeItem('irahni_selected_product_size');
  sessionStorage.removeItem('irahni_selected_product_category');

  filterAndRender();
  updateGeneralContactLinks();
});

function getProductCategory(p) {
  if (p.category) return p.category.toLowerCase();
  const img  = (p.imageUrl   || '').toLowerCase();
  const name = (p.name       || '').toLowerCase();
  const desc = (p.description|| '').toLowerCase();
  if (img.includes('propeller') || name.includes('propeller') || desc.includes('propeller') ||
      name.includes('spitfire')  || name.includes('boeing')   || name.includes('concorde')) {
    return 'propeller';
  }
  return 'lamp';
}

/**
 * Returns an ordered image gallery array for a product.
 * Falls back to repeating the product's single imageUrl with standard view labels.
 */
function getGalleryImages(p) {
  if (p.images && Array.isArray(p.images) && p.images.length > 0) {
    return p.images;
  }
  const base = p.imageUrl || 'images/hero.jpg';
  return [
    { url: base, label: 'Front View' },
    { url: base, label: 'Back View' },
    { url: base, label: 'Side View' },
    { url: base, label: 'Top View' },
    { url: base, label: 'Detail View' }
  ];
}

function filterAndRender() {
  const container = document.querySelector('.product-grid');
  if (!container) return;

  let filtered = allProducts;
  if (currentFilter !== 'all') {
    filtered = allProducts.filter(p => getProductCategory(p) === currentFilter);
  }
  renderProducts(filtered, container);
}

function initFilterButtons() {
  const buttons = document.querySelectorAll('.filter-btn');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      filterAndRender();
    });
  });
}

/**
 * Real-time or One-time Fetch from Firestore 'products' collection
 */
async function fetchProductsFromFirestore() {
  const container = document.querySelector('.product-grid');
  if (!container) return;

  try {
    const productsRef = collection(db, 'products');

    onSnapshot(productsRef, (snapshot) => {
      if (!snapshot.empty) {
        allProducts = [];
        snapshot.forEach(doc => {
          allProducts.push({ id: doc.id, ...doc.data() });
        });
      } else {
        console.log("Firestore collection 'products' is empty. Rendering curated fallback collection.");
        allProducts = [...fallbackProducts];
      }
      filterAndRender();
    }, (error) => {
      console.warn("Firestore access notice (credentials placeholder active). Rendering fallback products:", error.message);
      allProducts = [...fallbackProducts];
      filterAndRender();
    });

  } catch (err) {
    console.warn("Firestore initialization error, rendering local dataset:", err);
    allProducts = [...fallbackProducts];
    filterAndRender();
  }
}

/**
 * Price Mapper based on Category and Size
 */
function getProductPrice(category, size) {
  if (category === 'propeller') {
    if (size === '3 Feet') return 24999;
    if (size === '4 Feet') return 29999;
    if (size === '5 Feet') return 34999;
    return 29999;
  } else {
    if (size === 'Small')  return 8999;
    if (size === 'Medium') return 11999;
    if (size === 'Large')  return 14999;
    return 11999;
  }
}

/**
 * Formats a standardized enquiry message
 */
function buildEnquiryMessage(productName, selectedSize, category) {
  const categoryLabel = category === 'propeller' ? 'Vintage Aircraft Propeller' : 'Wooden Table Lamp';
  const isGeneral = productName === categoryLabel || productName === 'Aircraft Propeller/Lamp';

  if (isGeneral) {
    return `Hi Irahni Decors,\n\nI'm interested in:\n\nProduct:\n${productName}\n\nSize:\n${selectedSize}\n\nPlease share more details.`;
  } else {
    return `Hi Irahni Decors,\n\nI'm interested in:\n\nProduct:\n${productName}\n\nSize:\n${selectedSize}\n\nCategory:\n${categoryLabel}\n\nPlease share more details.`;
  }
}

/**
 * Helper to generate a structured WhatsApp order URL
 */
function buildWhatsAppOrderUrl(productName, selectedSize, category) {
  const phoneNumber = "919087781312";
  const message = buildEnquiryMessage(productName, selectedSize, category);
  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Render Product Array into HTML DOM Cards (with gallery)
 */
function renderProducts(products, container) {
  container.innerHTML = products.map(p => {
    const category    = getProductCategory(p);
    const sizes       = category === 'propeller' ? ['3 Feet', '4 Feet', '5 Feet'] : ['Small', 'Medium', 'Large'];
    const defaultSize = category === 'propeller' ? '4 Feet' : 'Medium';
    const price       = getProductPrice(category, defaultSize);

    const sizeButtonsHtml = sizes.map(size => {
      const activeClass = size === defaultSize ? 'active' : '';
      return `<button class="size-btn ${activeClass}" data-size="${size}" aria-label="Select size ${size}">${size}</button>`;
    }).join('');

    // Build gallery images array and register in map
    const galleryImages = getGalleryImages(p);
    productGalleryMap.set(p.id, galleryImages);

    const thumbsHtml = galleryImages.map((img, idx) => `
      <button class="thumb-btn ${idx === 0 ? 'active' : ''}" data-index="${idx}" aria-label="${escapeHTML(img.label)}">
        <img src="${escapeHTML(img.url)}" alt="${escapeHTML(img.label)}" loading="lazy" decoding="async">
      </button>`
    ).join('');

    return `
    <article class="product-card" id="product-${p.id}">

      <!-- Gallery Stage -->
      <div class="gallery-stage" data-index="0" data-total="${galleryImages.length}">
        <img src="${escapeHTML(galleryImages[0].url)}"
             alt="${escapeHTML(p.name)} — ${escapeHTML(galleryImages[0].label)}"
             class="gallery-main-img"
             loading="lazy" decoding="async">
        <span class="product-badge">${escapeHTML(p.badge || 'Limited Edition')}</span>
        <button class="gallery-arrow gallery-arrow-prev" aria-label="Previous image">&#8249;</button>
        <button class="gallery-arrow gallery-arrow-next" aria-label="Next image">&#8250;</button>
        <span class="gallery-view-label">${escapeHTML(galleryImages[0].label)}</span>
      </div>

      <!-- Thumbnail Strip -->
      <div class="gallery-thumbs" role="group" aria-label="Image views">
        ${thumbsHtml}
      </div>

      <!-- Product Body -->
      <div class="product-body">
        <h3 class="product-title">${escapeHTML(p.name)}</h3>
        <p class="product-description">${escapeHTML(p.description)}</p>

        <div class="product-size-selector">
          <span class="size-selector-label">Select Size</span>
          <div class="size-buttons">
            ${sizeButtonsHtml}
          </div>
        </div>

        <div class="product-footer">
          <data value="${price}" class="product-price">&#8377;${Number(price).toLocaleString('en-IN')}</data>
          <a href="${buildWhatsAppOrderUrl(p.name, defaultSize, category)}" class="btn btn-card-order" target="_blank" rel="noopener noreferrer">
            Order on WhatsApp
          </a>
        </div>
      </div>
    </article>`;
  }).join('');

  // Attach gallery image data to newly rendered stages
  initGalleries();

  // Trigger scroll reveal observer (app.js)
  document.dispatchEvent(new CustomEvent('productsRendered'));
}

/* ==========================================================================
   GALLERY CONTROLLER
   ========================================================================== */

/**
 * Ensures the shared fullscreen zoom overlay exists in the DOM (created once).
 */
function ensureZoomOverlay() {
  if (document.getElementById('gallery-zoom-overlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'gallery-zoom-overlay';
  overlay.className = 'gallery-zoom-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Product image zoom');
  overlay.innerHTML = `
    <div class="gallery-zoom-backdrop"></div>
    <div class="gallery-zoom-content">
      <img id="gallery-zoom-img" class="gallery-zoom-img" src="" alt="" loading="eager">
      <span id="gallery-zoom-label" class="gallery-zoom-label"></span>
      <button class="gallery-zoom-close" aria-label="Close zoom">&#10005;</button>
      <button class="gallery-zoom-arrow gallery-zoom-prev" aria-label="Previous image">&#8249;</button>
      <button class="gallery-zoom-arrow gallery-zoom-next" aria-label="Next image">&#8250;</button>
    </div>`;
  document.body.appendChild(overlay);

  overlay.querySelector('.gallery-zoom-backdrop').addEventListener('click', closeZoom);
  overlay.querySelector('.gallery-zoom-close').addEventListener('click', closeZoom);
  overlay.querySelector('.gallery-zoom-prev').addEventListener('click', () => navigateZoom(-1));
  overlay.querySelector('.gallery-zoom-next').addEventListener('click', () => navigateZoom(1));
}

/**
 * Attaches images to each rendered .gallery-stage via WeakMap, then
 * sets up delegated event listeners on the product grid (once only).
 */
function initGalleries() {
  ensureZoomOverlay();

  // Wire up each stage node in the freshly rendered DOM
  document.querySelectorAll('.gallery-stage').forEach(stage => {
    const card = stage.closest('.product-card');
    if (!card) return;
    const productId = card.id.replace('product-', '');
    const images = productGalleryMap.get(productId);
    if (images) galleryData.set(stage, images);
  });

  // Event listeners are registered once on the container (delegation)
  if (galleriesInitialized) return;
  galleriesInitialized = true;

  const grid = document.querySelector('.product-grid');
  if (!grid) return;

  // Thumbnail clicks
  grid.addEventListener('click', e => {
    const thumb = e.target.closest('.thumb-btn');
    if (!thumb) return;
    const stage = thumb.closest('.product-card').querySelector('.gallery-stage');
    switchImage(stage, parseInt(thumb.dataset.index, 10));
  });

  // Arrow navigation
  grid.addEventListener('click', e => {
    const prev = e.target.closest('.gallery-arrow-prev');
    const next = e.target.closest('.gallery-arrow-next');
    if (prev) {
      const stage = prev.closest('.gallery-stage');
      switchImage(stage, parseInt(stage.dataset.index, 10) - 1);
    }
    if (next) {
      const stage = next.closest('.gallery-stage');
      switchImage(stage, parseInt(stage.dataset.index, 10) + 1);
    }
  });

  // Click main image → open zoom
  grid.addEventListener('click', e => {
    const img = e.target.closest('.gallery-main-img');
    if (!img) return;
    openZoom(img.closest('.gallery-stage'));
  });

  // Touch swipe (horizontal) for product gallery cards
  let touchStartX = 0;
  let touchStartY = 0;
  grid.addEventListener('touchstart', e => {
    const stage = e.target.closest('.gallery-stage');
    if (stage && e.touches.length === 1) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }
  }, { passive: true });

  grid.addEventListener('touchend', e => {
    const stage = e.target.closest('.gallery-stage');
    if (!stage || !e.changedTouches || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    // Ensure predominantly horizontal swipe
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) {
      switchImage(stage, parseInt(stage.dataset.index, 10) + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  // Touch swipe support for fullscreen zoom overlay
  const zoomOverlay = document.getElementById('gallery-zoom-overlay');
  if (zoomOverlay) {
    let zoomTouchStartX = 0;
    let zoomTouchStartY = 0;
    zoomOverlay.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        zoomTouchStartX = e.touches[0].clientX;
        zoomTouchStartY = e.touches[0].clientY;
      }
    }, { passive: true });

    zoomOverlay.addEventListener('touchend', e => {
      if (!zoomOverlay.classList.contains('open') || !e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - zoomTouchStartX;
      const dy = e.changedTouches[0].clientY - zoomTouchStartY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        navigateZoom(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  // Keyboard: close zoom / navigate while zoom is open
  document.addEventListener('keydown', e => {
    const overlay = document.getElementById('gallery-zoom-overlay');
    if (!overlay || !overlay.classList.contains('open')) return;
    if (e.key === 'Escape')      { e.preventDefault(); closeZoom(); }
    if (e.key === 'ArrowLeft')   { e.preventDefault(); navigateZoom(-1); }
    if (e.key === 'ArrowRight')  { e.preventDefault(); navigateZoom(1); }
  });
}

/**
 * Cross-fades the gallery stage to a new image index. Wraps around.
 */
function switchImage(stage, newIndex) {
  if (!stage) return;
  const images = galleryData.get(stage);
  if (!images || images.length === 0) return;

  const total = images.length;
  newIndex = ((newIndex % total) + total) % total;

  const mainImg  = stage.querySelector('.gallery-main-img');
  const viewLabel = stage.querySelector('.gallery-view-label');
  const card     = stage.closest('.product-card');
  const thumbs   = card ? card.querySelectorAll('.thumb-btn') : [];

  // Fade out → swap → fade in
  mainImg.style.opacity = '0';
  setTimeout(() => {
    mainImg.src = images[newIndex].url;
    const baseName = mainImg.alt.split('—')[0].trim();
    mainImg.alt = `${baseName} — ${images[newIndex].label}`;
    mainImg.style.opacity = '1';
  }, 220);

  if (viewLabel) viewLabel.textContent = images[newIndex].label;
  thumbs.forEach((t, i) => t.classList.toggle('active', i === newIndex));
  stage.dataset.index = newIndex;
}

/**
 * Opens the fullscreen zoom overlay for the given gallery stage.
 */
function openZoom(stage) {
  if (!stage) return;
  const images = galleryData.get(stage);
  if (!images) return;

  zoomActiveStage = stage;
  const idx = parseInt(stage.dataset.index, 10) || 0;

  const overlay  = document.getElementById('gallery-zoom-overlay');
  const zoomImg  = document.getElementById('gallery-zoom-img');
  const zoomLabel = document.getElementById('gallery-zoom-label');

  zoomImg.src = images[idx].url;
  zoomImg.alt = images[idx].label;
  if (zoomLabel) zoomLabel.textContent = images[idx].label;

  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

/**
 * Closes the fullscreen zoom overlay.
 */
function closeZoom() {
  const overlay = document.getElementById('gallery-zoom-overlay');
  if (overlay) overlay.classList.remove('open');
  document.body.style.overflow = '';
  zoomActiveStage = null;
}

/**
 * Navigates the zoom overlay forward or backward. Keeps card gallery in sync.
 */
function navigateZoom(direction) {
  if (!zoomActiveStage) return;
  const images = galleryData.get(zoomActiveStage);
  if (!images) return;

  const currentIdx = parseInt(zoomActiveStage.dataset.index, 10) || 0;
  const newIdx = ((currentIdx + direction) % images.length + images.length) % images.length;

  const zoomImg   = document.getElementById('gallery-zoom-img');
  const zoomLabel = document.getElementById('gallery-zoom-label');

  if (zoomImg) {
    zoomImg.style.opacity = '0';
    setTimeout(() => {
      zoomImg.src = images[newIdx].url;
      zoomImg.alt = images[newIdx].label;
      zoomImg.style.opacity = '1';
    }, 200);
  }
  if (zoomLabel) zoomLabel.textContent = images[newIdx].label;

  // Keep the card stage in sync
  switchImage(zoomActiveStage, newIdx);
}

/* ==========================================================================
   SIZE SELECTOR
   ========================================================================== */

document.addEventListener('click', e => {
  const sizeBtn = e.target.closest('.size-btn');
  if (!sizeBtn) return;

  const card     = sizeBtn.closest('.product-card');
  if (!card) return;

  const selector = sizeBtn.closest('.product-size-selector');
  const buttons  = selector.querySelectorAll('.size-btn');
  buttons.forEach(btn => btn.classList.remove('active'));
  sizeBtn.classList.add('active');

  const orderBtn    = card.querySelector('.btn-card-order');
  const priceEl     = card.querySelector('.product-price');
  const productName = card.querySelector('.product-title').textContent.trim();
  const selectedSize = sizeBtn.dataset.size;
  const category    = getProductCategory({ name: productName });
  const newPrice    = getProductPrice(category, selectedSize);

  if (priceEl) {
    priceEl.classList.add('updating');
    setTimeout(() => {
      priceEl.setAttribute('value', newPrice);
      priceEl.textContent = `\u20B9${Number(newPrice).toLocaleString('en-IN')}`;
      priceEl.classList.remove('updating');
    }, 200);
  }

  if (orderBtn) {
    orderBtn.href = buildWhatsAppOrderUrl(productName, selectedSize, category);
  }

  sessionStorage.setItem('irahni_selected_product_name',     productName);
  sessionStorage.setItem('irahni_selected_product_size',     selectedSize);
  sessionStorage.setItem('irahni_selected_product_category', category);

  updateGeneralContactLinks();
});

/* ==========================================================================
   GENERAL CONTACT LINKS
   ========================================================================== */

function updateGeneralContactLinks() {
  let productName  = sessionStorage.getItem('irahni_selected_product_name');
  let selectedSize = sessionStorage.getItem('irahni_selected_product_size');
  let category     = sessionStorage.getItem('irahni_selected_product_category');

  if (!productName) {
    const activeCategory = sessionStorage.getItem('irahni_category');
    if (activeCategory === 'propeller') {
      category = 'propeller'; productName = 'Vintage Aircraft Propeller'; selectedSize = '4 Feet';
    } else if (activeCategory === 'lamp') {
      category = 'lamp'; productName = 'Wooden Table Lamp'; selectedSize = 'Medium';
    } else {
      const phoneNumber = "919087781312";
      const message = buildEnquiryMessage('Aircraft Propeller/Lamp', 'Custom', 'none');
      const defaultUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
      [
        document.querySelector('.btn-nav-cta'),
        document.querySelector('#hero .btn-secondary'),
        document.querySelector('#contact .btn-whatsapp-large')
      ].forEach(link => { if (link) link.href = defaultUrl; });
      return;
    }
  }

  const url = buildWhatsAppOrderUrl(productName, selectedSize, category);
  [
    document.querySelector('.btn-nav-cta'),
    document.querySelector('#hero .btn-secondary'),
    document.querySelector('#contact .btn-whatsapp-large')
  ].forEach(link => { if (link) link.href = url; });
}

/* ==========================================================================
   INSTAGRAM CLIPBOARD COPY
   ========================================================================== */

function copyInstagramDetailsToClipboard(productName, selectedSize, category) {
  const message = buildEnquiryMessage(productName, selectedSize, category);
  navigator.clipboard.writeText(message).then(() => {
    showToastNotification("Enquiry details copied to clipboard!");
  }).catch(err => {
    console.warn("Clipboard copy failed:", err);
  });
}

function showToastNotification(message) {
  let toast = document.querySelector('.premium-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'premium-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.offsetHeight; // force reflow
  toast.classList.add('visible');
  setTimeout(() => toast.classList.remove('visible'), 2500);
}

document.addEventListener('click', e => {
  const instaLink = e.target.closest('a[href*="instagram.com"]');
  if (!instaLink) return;

  let productName  = sessionStorage.getItem('irahni_selected_product_name');
  let selectedSize = sessionStorage.getItem('irahni_selected_product_size');
  let category     = sessionStorage.getItem('irahni_selected_product_category');

  if (!productName) {
    const activeCategory = sessionStorage.getItem('irahni_category');
    if (activeCategory === 'propeller') {
      category = 'propeller'; productName = 'Vintage Aircraft Propeller'; selectedSize = '4 Feet';
    } else if (activeCategory === 'lamp') {
      category = 'lamp'; productName = 'Wooden Table Lamp'; selectedSize = 'Medium';
    } else {
      category = 'none'; productName = 'Aircraft Propeller/Lamp'; selectedSize = 'Custom';
    }
  }

  copyInstagramDetailsToClipboard(productName, selectedSize, category);
});

/* ==========================================================================
   UTILITIES
   ========================================================================== */

function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#039;');
}

/* ==========================================================================
   CUSTOM DESIGN FORM
   ========================================================================== */

function initCustomDesignForm() {
  const customForm = document.getElementById('custom-design-form');
  if (!customForm) return;

  const updateFormCategory = () => {
    const activeCat = sessionStorage.getItem('irahni_category');
    const catSelect = document.getElementById('custom-category');
    const catGroup = catSelect ? catSelect.closest('.form-group-custom') : null;
    if (catSelect) {
      if (activeCat === 'propeller') {
        catSelect.value = "Aircraft Propeller";
        if (catGroup) catGroup.style.display = 'none';
      } else if (activeCat === 'lamp') {
        catSelect.value = "Handmade Lamp";
        if (catGroup) catGroup.style.display = 'none';
      } else {
        catSelect.value = "";
        if (catGroup) catGroup.style.display = 'block';
      }
    }
  };

  updateFormCategory();
  document.addEventListener('categoryFilterChanged', updateFormCategory);

  customForm.addEventListener('submit', e => {
    e.preventDefault();

    const name         = document.getElementById('custom-name').value.trim();
    const phone        = document.getElementById('custom-phone').value.trim();
    const category     = document.getElementById('custom-category').value;
    const requirements = document.getElementById('custom-requirements').value.trim();

    const phoneNumber = "919087781312";
    const message =
`Hi Irahni Decors,

I would like to request a Custom Design:

Name:
${name}

Phone:
${phone}

Category:
${category}

Requirements:
${requirements}`;

    const waUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  });
}
