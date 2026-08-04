/**
 * IRAHNI DECORS — ADMIN & PARTNER PORTAL JAVASCRIPT
 * Role-Based Access Control CRUD Interface with Cloud Firestore Sync
 */

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  doc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot,
  getDocs,
  query,
  where
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// Firebase Configuration (Matching client config)
const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "aircraft-lamp.firebaseapp.com",
  projectId: "aircraft-lamp",
  storageBucket: "aircraft-lamp.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};

// Guard against duplicate-app initialization
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);

// Role Context
let currentUser = null;

document.addEventListener('DOMContentLoaded', () => {
  currentUser = checkAuthStatus();
  if (!currentUser) return;

  setupUIForRole();
  setupAuthListeners();
  setupFormListeners();
  setupImagePreview();
  setupImageFileUpload();
  listenToFirestoreInventory();

  if (currentUser.role === 'admin') {
    setupPartnerManagement();
    setupSettingsManagement();
  }
});

/* --------------------------------------------------------------------------
   1. AUTHENTICATION & ROLE VERIFICATION
   -------------------------------------------------------------------------- */
function checkAuthStatus() {
  const userStr = sessionStorage.getItem('irahni_user');
  if (!userStr) {
    window.location.href = 'login.html';
    return null;
  }
  return JSON.parse(userStr);
}

function setupUIForRole() {
  const userDisplay = document.getElementById('user-display');
  if (userDisplay && currentUser) {
    userDisplay.textContent = `Logged in as: ${currentUser.username} (${currentUser.role.toUpperCase()})`;
  }

  // Admin Panels Toggle
  const partnerSection = document.getElementById('partner-section');
  const settingsSection = document.getElementById('settings-section');

  if (currentUser.role === 'admin') {
    if (partnerSection) partnerSection.hidden = false;
    if (settingsSection) settingsSection.hidden = false;
  }
}

function setupAuthListeners() {
  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      sessionStorage.removeItem('irahni_user');
      window.location.href = 'login.html';
    });
  }
}

/**
 * Robust helper to verify if the active partner session has been revoked by admin
 */
async function verifySessionActive() {
  if (!currentUser) return false;
  if (currentUser.role === 'admin') return true;

  try {
    const q = query(
      collection(db, 'partners'), 
      where('username', '==', currentUser.username)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      alert("Your partner session has been revoked by the administrator.");
      sessionStorage.removeItem('irahni_user');
      window.location.href = 'login.html';
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Session check warning:", err);
    return true; // Proceed if query fails due to local configuration
  }
}

/* --------------------------------------------------------------------------
   2. IMAGE UPLOAD & PREVIEW CONTROLLER
   -------------------------------------------------------------------------- */
function setupImagePreview() {
  const imgInput = document.getElementById('prod-image');
  const container = document.getElementById('image-preview-container');
  const preview = document.getElementById('image-preview');

  if (imgInput) {
    imgInput.addEventListener('input', () => {
      const url = imgInput.value.trim();
      if (url) {
        preview.src = url;
        container.hidden = false;
      } else {
        container.hidden = true;
      }
    });
  }
}

function setupImageFileUpload() {
  const fileInput = document.getElementById('prod-image-file');
  const urlInput = document.getElementById('prod-image');

  if (fileInput && urlInput) {
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          urlInput.value = event.target.result;
          // Trigger input event to render the preview image box
          urlInput.dispatchEvent(new Event('input'));
        };
        reader.readAsDataURL(file);
      }
    });
  }
}

/* --------------------------------------------------------------------------
   3. FIRESTORE REAL-TIME INVENTORY LISTENER
   -------------------------------------------------------------------------- */
function listenToFirestoreInventory() {
  const listContainer = document.getElementById('admin-product-list');
  const countBadge = document.getElementById('product-count');
  if (!listContainer) return;

  const productsRef = collection(db, 'products');

  onSnapshot(productsRef, (snapshot) => {
    if (snapshot.empty) {
      listContainer.innerHTML = '<div class="empty-state">No products found in Firestore. Add your first item.</div>';
      countBadge.textContent = '0 items';
      return;
    }

    const items = [];
    snapshot.forEach(doc => {
      items.push({ id: doc.id, ...doc.data() });
    });

    countBadge.textContent = `${items.length} items`;
    renderAdminProductList(items, listContainer);
  }, (err) => {
    console.warn("Firestore products snapshot error:", err);
    listContainer.innerHTML = `<div class="empty-state">Unable to load inventory.<br><small>${err.message}</small></div>`;
  });
}

/* --------------------------------------------------------------------------
   4. RENDER INVENTORY CATALOG LIST
   -------------------------------------------------------------------------- */
function renderAdminProductList(items, container) {
  container.innerHTML = items.map(item => {
    const createdBy = item.createdBy || 'admin';
    const isOwner = currentUser.role === 'admin' || createdBy === currentUser.username;
    
    // Dynamic action buttons rendering based on ownership checks
    let actionButtons = '';
    if (isOwner) {
      actionButtons = `
        <button class="btn btn-sm btn-outline btn-edit" data-id="${item.id}">Edit</button>
        <button class="btn btn-sm btn-danger btn-delete" data-id="${item.id}" data-name="${escapeHTML(item.name)}">Delete</button>
      `;
    } else {
      actionButtons = `<span style="font-size: 0.75rem; color: var(--text-muted); font-style: italic;">View Only</span>`;
    }

    const visibilityStatus = item.hidden ? `<span style="color: var(--accent-red); margin-left: 0.5rem;">[Hidden]</span>` : '';
    const featuredStatus = item.featured ? `<span style="color: var(--accent-green); margin-left: 0.5rem;">[Featured]</span>` : '';

    return `
      <div class="admin-item" data-id="${item.id}">
        <img src="${item.imageUrl || '../images/hero.jpg'}" alt="${escapeHTML(item.name)}" class="item-thumb" onerror="this.src='../images/hero.jpg'">
        
        <div class="item-info">
          <h4>${escapeHTML(item.name)} ${featuredStatus} ${visibilityStatus}</h4>
          <div class="item-meta">
            <span class="item-badge" style="text-transform: capitalize;">${escapeHTML(item.category || 'N/A')}</span>
            <span class="item-price">$${Number(item.price || 0).toLocaleString()} USD</span>
            <span style="color: var(--text-muted); font-size: 0.75rem; font-family: var(--font-mono);">Owner: ${escapeHTML(createdBy)}</span>
          </div>
          <p class="item-desc">${escapeHTML(item.description)}</p>
        </div>

        <div class="item-actions">
          ${actionButtons}
        </div>
      </div>
    `;
  }).join('');

  // Store data mapping for Edit action references
  const itemMap = {};
  items.forEach(item => { itemMap[item.id] = item; });

  // Attach button event handlers
  container.querySelectorAll('.btn-edit').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      if (itemMap[id]) {
        enterEditMode(itemMap[id]);
      }
    });
  });

  container.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const name = btn.getAttribute('data-name');
      confirmAndDeleteProduct(id, name);
    });
  });
}

/* --------------------------------------------------------------------------
   5. FORM CONTROLLER (CREATE & UPDATE)
   -------------------------------------------------------------------------- */
function setupFormListeners() {
  const form = document.getElementById('product-form');
  const btnCancel = document.getElementById('btn-cancel-edit');
  if (!form) return;

  const categorySelect = document.getElementById('prod-category');
  const sizesInput = document.getElementById('prod-sizes');
  const sizesHint = document.getElementById('prod-sizes-hint');

  if (categorySelect && sizesInput && sizesHint) {
    categorySelect.addEventListener('change', () => {
      if (categorySelect.value === 'propeller') {
        sizesInput.placeholder = "e.g. 3 Feet, 4 Feet, 5 Feet";
        sizesHint.textContent = "Propellers must only use foot-based sizes (e.g. 3 Feet, 4 Feet, 5 Feet).";
      } else if (categorySelect.value === 'lamp') {
        sizesInput.placeholder = "e.g. Small, Medium, Large";
        sizesHint.textContent = "Lamps must only use dimension-based sizes (e.g. Small, Medium, Large).";
      } else {
        sizesInput.placeholder = "e.g. 3 Feet, 4 Feet, 5 Feet or Small, Medium, Large";
        sizesHint.textContent = "";
      }
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Revocation checkpoint
    const active = await verifySessionActive();
    if (!active) return;

    const id = document.getElementById('product-id').value;
    const name = document.getElementById('prod-name').value.trim();
    const category = document.getElementById('prod-category').value;
    const price = parseFloat(document.getElementById('prod-price').value);
    const sizesStr = document.getElementById('prod-sizes').value.trim();
    const badge = document.getElementById('prod-badge').value.trim();
    const imageUrl = document.getElementById('prod-image').value.trim();
    const description = document.getElementById('prod-desc').value.trim();
    const specifications = document.getElementById('prod-specs').value.trim();
    const featured = document.getElementById('prod-featured').checked;
    const hidden = document.getElementById('prod-hidden').checked;

    // Format sizes comma list into array
    const sizes = sizesStr.split(',').map(s => s.trim()).filter(Boolean);

    // Validation: check sizes match category
    const submitBtn = document.getElementById('btn-submit-form');
    if (category === 'propeller') {
      const hasLampSizes = sizes.some(s => ['small', 'medium', 'large'].includes(s.toLowerCase()));
      if (hasLampSizes) {
        alert("Propeller sizes cannot contain Small, Medium, or Large. Please use foot-based sizes (e.g. 3 Feet, 4 Feet, 5 Feet).");
        return;
      }
    } else if (category === 'lamp') {
      const hasPropSizes = sizes.some(s => s.toLowerCase().includes('feet') || s.toLowerCase().includes('foot') || s.toLowerCase().includes('ft'));
      if (hasPropSizes) {
        alert("Lamp sizes cannot contain foot-based measurements. Please use standard sizes (e.g. Small, Medium, Large).");
        return;
      }
    }

    const productData = {
      name,
      category,
      price,
      sizes,
      badge,
      imageUrl,
      description,
      specifications,
      featured,
      hidden,
      updatedAt: new Date().toISOString()
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    try {
      if (id) {
        // UPDATE Mode
        await updateDoc(doc(db, 'products', id), productData);
        alert(`Product "${name}" updated successfully!`);
      } else {
        // CREATE Mode
        productData.createdBy = currentUser.username;
        productData.createdAt = new Date().toISOString();
        await addDoc(collection(db, 'products'), productData);
        alert(`Product "${name}" added to inventory!`);
      }

      resetForm();
    } catch (error) {
      console.error("Firestore operation failed:", error);
      alert(`Error saving product: ${error.message}`);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = id ? 'Update Product' : 'Add Product to Inventory';
    }
  });

  if (btnCancel) {
    btnCancel.addEventListener('click', () => {
      resetForm();
    });
  }
}

function enterEditMode(item) {
  document.getElementById('product-id').value = item.id;
  document.getElementById('prod-name').value = item.name || '';
  document.getElementById('prod-category').value = item.category || '';
  document.getElementById('prod-price').value = item.price || 0;
  document.getElementById('prod-sizes').value = item.sizes ? item.sizes.join(', ') : '';
  document.getElementById('prod-badge').value = item.badge || '';
  document.getElementById('prod-image').value = item.imageUrl || '';
  document.getElementById('prod-desc').value = item.description || '';
  document.getElementById('prod-specs').value = item.specifications || '';
  document.getElementById('prod-featured').checked = !!item.featured;
  document.getElementById('prod-hidden').checked = !!item.hidden;

  // Trigger category select change event to refresh helper texts
  const categorySelect = document.getElementById('prod-category');
  if (categorySelect) categorySelect.dispatchEvent(new Event('change'));

  // Render Image Preview
  const previewContainer = document.getElementById('image-preview-container');
  const preview = document.getElementById('image-preview');
  if (item.imageUrl) {
    preview.src = item.imageUrl;
    previewContainer.hidden = false;
  } else {
    previewContainer.hidden = true;
  }

  document.getElementById('form-title').textContent = 'Edit Product';
  document.getElementById('btn-submit-form').textContent = 'Update Product';
  document.getElementById('btn-cancel-edit').hidden = false;

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetForm() {
  const form = document.getElementById('product-form');
  if (form) form.reset();
  
  document.getElementById('product-id').value = '';
  document.getElementById('image-preview-container').hidden = true;
  document.getElementById('form-title').textContent = 'Add New Product';
  document.getElementById('btn-submit-form').textContent = 'Add Product to Inventory';
  
  const cancelBtn = document.getElementById('btn-cancel-edit');
  if (cancelBtn) cancelBtn.hidden = true;

  // Clear helper texts and reset category select
  const categorySelect = document.getElementById('prod-category');
  if (categorySelect) categorySelect.dispatchEvent(new Event('change'));
}

/* --------------------------------------------------------------------------
   6. DELETE CONTROLLER
   -------------------------------------------------------------------------- */
async function confirmAndDeleteProduct(id, name) {
  // Revocation checkpoint
  const active = await verifySessionActive();
  if (!active) return;

  if (confirm(`Are you sure you want to delete "${name}" from inventory?`)) {
    try {
      await deleteDoc(doc(db, 'products', id));
      alert(`Product "${name}" deleted.`);
    } catch (err) {
      console.error("Delete failed:", err);
      alert(`Could not delete product: ${err.message}`);
    }
  }
}

/* --------------------------------------------------------------------------
   7. PARTNER MANAGEMENT (ADMIN ONLY)
   -------------------------------------------------------------------------- */
function setupPartnerManagement() {
  const partnerForm = document.getElementById('partner-form');
  if (!partnerForm) return;

  partnerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('partner-username').value.trim();
    const password = document.getElementById('partner-password').value.trim();

    // Prevent duplicate partner account usernames
    try {
      const q = query(collection(db, 'partners'), where('username', '==', username));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        alert("A partner account with this username already exists!");
        return;
      }

      await addDoc(collection(db, 'partners'), {
        username,
        password,
        role: 'partner',
        invitedAt: new Date().toISOString()
      });

      alert(`Partner "${username}" invited successfully!`);
      partnerForm.reset();
    } catch (err) {
      console.error("Adding partner failed:", err);
      alert(`Error inviting partner: ${err.message}`);
    }
  });

  listenToPartners();
}

function listenToPartners() {
  const listContainer = document.getElementById('partner-list');
  if (!listContainer) return;

  const partnersRef = collection(db, 'partners');

  onSnapshot(partnersRef, (snapshot) => {
    if (snapshot.empty) {
      listContainer.innerHTML = '<div style="font-size: 0.8125rem; color: var(--text-muted); font-style: italic;">No active partners invited yet.</div>';
      return;
    }

    const partners = [];
    snapshot.forEach(doc => {
      partners.push({ id: doc.id, ...doc.data() });
    });

    listContainer.innerHTML = partners.map(p => `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.625rem 0.875rem; background: var(--bg-main); border: 1px solid var(--color-border); border-radius: 8px;">
        <span style="font-size: 0.875rem; color: var(--text-primary); font-family: var(--font-mono);">${escapeHTML(p.username)}</span>
        <button class="btn btn-sm btn-danger btn-revoke-partner" data-id="${p.id}" data-username="${escapeHTML(p.username)}" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;">Revoke</button>
      </div>
    `).join('');

    listContainer.querySelectorAll('.btn-revoke-partner').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const username = btn.getAttribute('data-username');
        revokePartnerAccess(id, username);
      });
    });
  });
}

async function revokePartnerAccess(id, username) {
  if (confirm(`Revoke access for partner "${username}" immediately?`)) {
    try {
      await deleteDoc(doc(db, 'partners', id));
      alert(`Partner "${username}" access revoked.`);
    } catch (err) {
      console.error("Revoke access failed:", err);
      alert(`Error revoking access: ${err.message}`);
    }
  }
}

/* --------------------------------------------------------------------------
   8. WEBSITE SETTINGS (ADMIN ONLY)
   -------------------------------------------------------------------------- */
function setupSettingsManagement() {
  const settingsForm = document.getElementById('settings-form');
  if (!settingsForm) return;

  // Read current setting placeholders or values if stored in database
  settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const storefrontName = document.getElementById('setting-storename').value.trim();
    const maintenanceMode = document.getElementById('setting-maintenance').checked;

    // Simulate saving settings (standard client mock for non-server setups)
    localStorage.setItem('settings_storename', storefrontName);
    localStorage.setItem('settings_maintenance', maintenanceMode);

    alert("Settings saved successfully!");
  });

  // Load saved setting placeholders on init
  const savedName = localStorage.getItem('settings_storename');
  const savedMaint = localStorage.getItem('settings_maintenance');

  if (savedName) {
    document.getElementById('setting-storename').value = savedName;
  }
  if (savedMaint === 'true') {
    document.getElementById('setting-maintenance').checked = true;
  }
}

/* --------------------------------------------------------------------------
   9. SECURITY ESCAPING
   -------------------------------------------------------------------------- */
function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
