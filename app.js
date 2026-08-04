/**
 * IRAHNI DECORS — LIGHTWEIGHT VANILLA JAVASCRIPT
 * Zero Dependencies / Pure Vanilla JS
 * 
 * Features:
 * 1. Navbar Scroll Shrink & Glass Intensity
 * 2. IntersectionObserver Fade-In on Scroll
 * 3. Smooth Anchor Link Scrolling
 * 4. Responsive Mobile Nav Drawer Toggle
 * 5. Subtle Magnetic & Glow Button Hover Effects
 * 6. Premium Landing Selection Overlay Controller
 */

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

function initApp() {
  initNavbarScroll();
  initScrollFadeIn();
  initSmoothScroll();
  initMobileMenu();
  initButtonHoverEffects();
  initLandingOverlay();
}

/* --------------------------------------------------------------------------
   1. NAVBAR SCROLL ANIMATION
   -------------------------------------------------------------------------- */
function initNavbarScroll() {
  const header = document.querySelector('.header');
  if (!header) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  }, { passive: true });
}

/* --------------------------------------------------------------------------
   2. FADE-IN ON SCROLL (IntersectionObserver)
   -------------------------------------------------------------------------- */
function initScrollFadeIn() {
  const targets = document.querySelectorAll(
    '.section-title, .section-subtitle, .product-card, .step-card, .testimonial-card, .insta-item, .about-visual, .about-text-content'
  );

  targets.forEach(el => {
    el.classList.add('reveal-on-scroll');
  });

  const observerOptions = {
    root: null,
    rootMargin: '0px 0px -50px 0px',
    threshold: 0.12
  };

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    });
  }, observerOptions);

  targets.forEach(el => observer.observe(el));

  // Re-observe if products are rendered dynamically via Firestore
  document.addEventListener('productsRendered', () => {
    const newCards = document.querySelectorAll('.product-card:not(.reveal-on-scroll)');
    newCards.forEach(card => {
      card.classList.add('reveal-on-scroll');
      observer.observe(card);
    });
  });
}


/* --------------------------------------------------------------------------
   3. SMOOTH SCROLLING FOR NAV LINKS
   -------------------------------------------------------------------------- */
function initSmoothScroll() {
  const links = document.querySelectorAll('a[href^="#"]');
  
  links.forEach(link => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (targetId === '#' || !targetId) return;

      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        e.preventDefault();

        // Close mobile menu if open
        const mainNav = document.querySelector('.main-nav');
        const toggleBtn = document.querySelector('.mobile-toggle');
        if (mainNav && mainNav.classList.contains('is-open')) {
          mainNav.classList.remove('is-open');
          if (toggleBtn) toggleBtn.classList.remove('active');
          document.body.style.overflow = '';
        }

        const headerOffset = 100;
        const elementPosition = targetEl.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    });
  });
}

/* --------------------------------------------------------------------------
   4. RESPONSIVE MOBILE MENU TOGGLE
   -------------------------------------------------------------------------- */
function initMobileMenu() {
  const headerContainer = document.querySelector('.header-container');
  const mainNav = document.querySelector('.main-nav');
  if (!headerContainer || !mainNav) return;

  let toggleBtn = document.querySelector('.mobile-toggle');
  if (!toggleBtn) {
    toggleBtn = document.createElement('button');
    toggleBtn.className = 'mobile-toggle';
    toggleBtn.setAttribute('aria-label', 'Toggle Navigation Menu');
    toggleBtn.innerHTML = '<span></span><span></span><span></span>';
    headerContainer.insertBefore(toggleBtn, headerContainer.children[1] || null);
  }

  const closeMenu = () => {
    mainNav.classList.remove('is-open');
    toggleBtn.classList.remove('active');
    document.body.style.overflow = '';
  };

  toggleBtn.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('is-open');
    toggleBtn.classList.toggle('active', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  // Close menu on nav link click or button click inside nav
  mainNav.addEventListener('click', (e) => {
    if (e.target.closest('.nav-link') || e.target.closest('.btn-change-collection') || e.target === mainNav) {
      closeMenu();
    }
  });

  // Close menu on Escape key press
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mainNav.classList.contains('is-open')) {
      closeMenu();
    }
  });
}

/* --------------------------------------------------------------------------
   5. LIGHTWEIGHT MAGNETIC BUTTON HOVER EFFECTS
   -------------------------------------------------------------------------- */
function initButtonHoverEffects() {
  const buttons = document.querySelectorAll('.btn');

  buttons.forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;

      btn.style.transform = `translate(${x * 0.08}px, ${y * 0.08 - 2}px)`;
    });

    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

/* --------------------------------------------------------------------------
   6. PREMIUM LANDING SELECTION OVERLAY CONTROLLER
   -------------------------------------------------------------------------- */
function initLandingOverlay() {
  const overlay = document.getElementById('landing-overlay');
  if (!overlay) return;

  const checkPersistedSelection = () => {
    const savedCategory = sessionStorage.getItem('irahni_category');
    if (savedCategory === 'lamp' || savedCategory === 'propeller') {
      overlay.style.display = 'none';
      overlay.classList.add('fade-out');
      document.body.classList.remove('landing-active');
      document.body.classList.add('filter-' + savedCategory);
      return true;
    }
    return false;
  };

  const setupChangeCollectionListener = () => {
    const btn = document.getElementById('btn-change-collection');
    if (!btn) return;
    
    // De-duplicate listeners by cloning
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    
    newBtn.addEventListener('click', () => {
      if (overlay) {
        overlay.style.display = 'flex';
        overlay.offsetHeight; // force layout recalculation
        overlay.classList.remove('fade-out');
      }
      document.body.classList.add('landing-active');
      document.body.classList.remove('filter-lamp', 'filter-propeller');
      sessionStorage.removeItem('irahni_category');
      
      // Dispatch category event so products.js resets to 'all'
      document.dispatchEvent(new CustomEvent('categoryFilterChanged'));
    });
  };

  // Check persisted selection
  const isPersisted = checkPersistedSelection();

  // If not persisted, lock scroll for landing screen
  if (!isPersisted) {
    document.body.classList.add('landing-active');
  }

  // ALWAYS setup switcher button listener
  setupChangeCollectionListener();

  const exploreButtons = overlay.querySelectorAll('.explore-btn');
  const panels = overlay.querySelectorAll('.landing-panel');

  const handleSelection = (target) => {
    sessionStorage.setItem('irahni_category', target);
    document.body.classList.add('filter-' + target);

    // Fade out overlay
    overlay.classList.add('fade-out');

    // Notify products loader to filter catalog dynamically
    document.dispatchEvent(new CustomEvent('categoryFilterChanged'));

    // Wait for fade transition, then clean up layout and scroll
    setTimeout(() => {
      overlay.style.display = 'none';
      document.body.classList.remove('landing-active');

      // Navigate smoothly to the collection section
      const collectionSection = document.getElementById('collection');
      if (collectionSection) {
        const headerOffset = 100;
        const elementPosition = collectionSection.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    }, 800); // matches transition in CSS
  };

  exploreButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = btn.dataset.target;
      handleSelection(target);
    });
  });

  panels.forEach(panel => {
    panel.addEventListener('click', () => {
      const btn = panel.querySelector('.explore-btn');
      if (btn) {
        const target = btn.dataset.target;
        handleSelection(target);
      }
    });

    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const btn = panel.querySelector('.explore-btn');
        if (btn) {
          const target = btn.dataset.target;
          handleSelection(target);
        }
      }
    });
  });
}
