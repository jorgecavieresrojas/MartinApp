// firebase.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp } from "firebase/app";
import {
  getReactNativePersistence,
  initializeAuth
} from "firebase/auth";

import {
  addDoc,
  collection,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc
} from "firebase/firestore";

import {
  getDownloadURL,
  getStorage, ref, uploadBytes
} from "firebase/storage";

// ✅ Config de tu proyecto (corrigiendo storageBucket a .appspot.com)
const firebaseConfig = {
  apiKey: "AIzaSyCdXzzzwvd0rctiOZR7KlCYPs18mKSTOgw",
  authDomain: "martinapp-d1197.firebaseapp.com",
  projectId: "martinapp-d1197",
  storageBucket: "martinapp-d1197.appspot.com", // <-- importante
  messagingSenderId: "521799556343",
  appId: "1:521799556343:web:05da91bc686760d4d547f2"
};

// 1) Inicializa la app
const app = initializeApp(firebaseConfig);

// 2) Auth con persistencia nativa (no uses getAuth aquí)
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

// 3) Firestore y Storage
export const db = getFirestore(app);
export const storage = getStorage(app);

// ---------- Helpers de perfil ----------
export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

export async function saveUserProfile(uid, profile) {
  await setDoc(doc(db, "users", uid), profile, { merge: true });
}

// ---------- Feed (posts) ----------
export async function createPost({ familyId, imageUri, text, authorName }) {
  // Sube imagen a Storage
  const blob = await (await fetch(imageUri)).blob();
  const filename = `posts/${familyId}/${Date.now()}.jpg`;
  const r = ref(storage, filename);
  await uploadBytes(r, blob);
  const url = await getDownloadURL(r);

  // Crea documento en Firestore
  await addDoc(collection(db, "families", familyId, "posts"), {
    imageUrl: url,
    text: text || "",
    authorName: authorName || "",
    createdAt: serverTimestamp(),
  });
}

export function listenPosts(familyId, cb) {
  const q = query(
    collection(db, "families", familyId, "posts"),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, snap => {
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
}

// ---------- Calendario (events) ----------
export async function createEvent({ familyId, title, dateISO, type, remindDays = [1, 2] }) {
  await addDoc(collection(db, "families", familyId, "events"), {
    title, dateISO, type, remindDays, createdAt: serverTimestamp(),
  });
}

export function listenEventsByMonth(familyId, yearMonth, cb) {
  const col = collection(db, "families", familyId, "events");
  return onSnapshot(col, snap => {
    const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    cb(all.filter(e => (e.dateISO || "").startsWith(yearMonth)));
  });
}
