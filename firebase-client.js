import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js';
import {
  getAnalytics,
  isSupported,
  logEvent,
} from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-analytics.js';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyDPJmAtc-e0zRdIKIZc1IT_Wp948r9ig4',
  authDomain: 'somalink-uoe.firebaseapp.com',
  projectId: 'somalink-uoe',
  storageBucket: 'somalink-uoe.firebasestorage.app',
  messagingSenderId: '338605180938',
  appId: '1:338605180938:web:40c88798b4b65d1265b7f3',
  measurementId: 'G-PM6BXF5QQM',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let analytics = null;
const analyticsReady = isSupported()
  .then((supported) => {
    if (!supported) return null;
    analytics = getAnalytics(app);
    logEvent(analytics, 'page_view', {
      page_title: document.title,
      page_location: window.location.href,
    });
    return analytics;
  })
  .catch((error) => {
    console.warn('Firebase Analytics is unavailable.', error);
    return null;
  });

window.SomalinkFirebase = {
  app,
  db,
  analyticsReady,
  logEvent(name, parameters = {}) {
    return analyticsReady.then((instance) => {
      if (instance) logEvent(instance, name, parameters);
    });
  },
  firestore: {
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    onSnapshot,
    query,
    where,
    serverTimestamp,
    Timestamp,
    writeBatch,
  },
};

window.dispatchEvent(new CustomEvent('somalink-firebase-ready', {
  detail: { app, db },
}));
