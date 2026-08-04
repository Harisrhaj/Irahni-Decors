/**
 * IRAHNI DECORS — ADMIN/PARTNER PORTAL LOGIN SCRIPT
 * Authenticates user credentials locally (Admin) or from Firestore (Partners)
 */

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
  getFirestore, 
  collection, 
  getDocs, 
  query, 
  where 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// Firebase Configuration (Matching admin.js / firebase.js)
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

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');
  const submitBtn = document.getElementById('btn-login-submit');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    loginError.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';

    // 1. Initial Admin Check
    if (username === 'admin' && password === 'admin123') {
      sessionStorage.setItem('irahni_user', JSON.stringify({ username: 'admin', role: 'admin' }));
      window.location.href = 'index.html';
      return;
    }

    // 2. Dynamic Partner Check in Firestore 'partners' collection
    try {
      const partnersRef = collection(db, 'partners');
      const q = query(partnersRef, where('username', '==', username), where('password', '==', password));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        sessionStorage.setItem('irahni_user', JSON.stringify({ username, role: 'partner' }));
        window.location.href = 'index.html';
      } else {
        loginError.textContent = "Incorrect username or password. Please try again.";
        loginError.hidden = false;
      }
    } catch (err) {
      console.error("Login verification query failed:", err);
      loginError.textContent = "Database connection error. Check credentials or Firestore configuration.";
      loginError.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    }
  });
});
