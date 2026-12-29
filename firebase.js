// Firebase client setup for BINGO.
// Firebase web config is public; database access is controlled by Realtime Database Rules.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyDnwkYNJTJpSJOkqKgQNVGDLicw72qh8fU",
  authDomain: "bingo-6af12.firebaseapp.com",
  databaseURL: "https://bingo-6af12-default-rtdb.firebaseio.com",
  projectId: "bingo-6af12",
  storageBucket: "bingo-6af12.firebasestorage.app",
  messagingSenderId: "315452407094",
  appId: "1:315452407094:web:1c3ed674561ee69c0c8797"
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const database = getDatabase(firebaseApp);
export const storage = getStorage(firebaseApp);
