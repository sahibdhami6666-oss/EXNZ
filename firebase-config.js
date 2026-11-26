// EXNZ Firebase web configuration. These values identify the web app; they are not account passwords.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBfZ-xrc_CjLu8atWeth64gcsh5ohTVOto",
  authDomain: "exnz-3c848.firebaseapp.com",
  projectId: "exnz-3c848",
  storageBucket: "exnz-3c848.firebasestorage.app",
  messagingSenderId: "736837818584",
  appId: "1:736837818584:web:e1f9508100cebaa30b1fad",
  measurementId: "G-58S52QLGJ4"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
