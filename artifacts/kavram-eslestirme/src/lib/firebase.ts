import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyAJpnJ6-wYmHnydwY6hRqp3dbUDZfjJWyI",
  authDomain: "kpss-yardimcisi.firebaseapp.com",
  projectId: "kpss-yardimcisi",
  storageBucket: "kpss-yardimcisi.firebasestorage.app",
  messagingSenderId: "922708039571",
  appId: "1:922708039571:web:a3ba75a3be67d048967a66",
  measurementId: "G-CC4SH7T8TP"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;
