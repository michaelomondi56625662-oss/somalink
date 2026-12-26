import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {
  getAnalytics,
  isSupported,
  logEvent,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js';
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
  orderBy,
  limit,
  runTransaction,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  uploadString,
  getDownloadURL,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js';
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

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
const storage = getStorage(app);
const auth = getAuth(app);
const authReady = setPersistence(auth, browserLocalPersistence);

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
  storage,
  auth,
  authReady,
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
    orderBy,
    limit,
    runTransaction,
    serverTimestamp,
    Timestamp,
    writeBatch,
  },
  storageApi: {
    ref: storageRef,
    uploadBytes,
    uploadString,
    getDownloadURL,
  },
  authApi: {
    onAuthStateChanged,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updateProfile,
    setPersistence,
  },
};

const pilotViewsRef = doc(db, 'stats', 'pilotViews');
runTransaction(db, async (transaction) => {
  const snapshot = await transaction.get(pilotViewsRef);
  const currentViews = snapshot.exists() ? Number(snapshot.data().totalViews || 0) : 0;
  transaction.set(pilotViewsRef, {
    totalViews: currentViews + 1,
    lastViewedAt: serverTimestamp(),
  }, { merge: true });
}).catch((error) => {
  console.warn('Could not update the SomaLink pilot page-view counter.', error);
});

window.dispatchEvent(new CustomEvent('somalink-firebase-ready', {
  detail: { app, db, storage, auth },
}));
