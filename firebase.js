// firebase.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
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
  getStorage,
  ref,
  uploadBytes,
  uploadString
} from "firebase/storage";

// ✅ Config de tu proyecto (corrigiendo storageBucket a .appspot.com)
const firebaseConfig = {
  apiKey: "AIzaSyCdXzzzwvd0rctiOZR7KlCYPs18mKSTOgw",
  authDomain: "martinapp-d1197.firebaseapp.com",
  projectId: "martinapp-d1197",
  storageBucket: "martinapp-d1197.firebasestorage.app", // <-- importante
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
// Forzamos el bucket explícitamente para evitar confusiones con rutas
export const storage = getStorage(app, "gs://martinapp-d1197.firebasestorage.app");
try { console.log("STORAGE_BUCKET:", storage?.app?.options?.storageBucket); } catch {}

// ---------- Helpers de perfil ----------
export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

export async function saveUserProfile(uid, profile) {
  await setDoc(doc(db, "users", uid), profile, { merge: true });
}

// ---------- Feed (posts) ----------
export async function createPost({ familyId, imageUri, imageBase64, mimeType, text, authorName }) {
  const isExpoGo = Constants?.appOwnership === 'expo';
  // Base64 en Expo Go está dando error de TypedArray/Blob; intentamos Blob primero.
  const preferBase64 = false;
  // Convierte URI local a Blob (método más estable en RN/Expo)
  async function uriToBlob(uri) {
    return await new Promise((resolve, reject) => {
      try {
        const xhr = new XMLHttpRequest();
        xhr.onload = function () {
          resolve(xhr.response);
        };
        xhr.onerror = function () {
          reject(new TypeError("Fallo de red al leer la imagen"));
        };
        xhr.responseType = "blob";
        xhr.open("GET", uri, true);
        xhr.send(null);
      } catch (err) {
        reject(err);
      }
    });
  }

  function extFromMime(mt) {
    if (!mt) return 'jpg';
    if (mt.includes('jpeg')) return 'jpg';
    if (mt.includes('png')) return 'png';
    if (mt.includes('heic')) return 'heic';
    if (mt.includes('heif')) return 'heif';
    if (mt.includes('webp')) return 'webp';
    return 'jpg';
  }
  const ext = extFromMime(mimeType);
  const filename = `posts/${familyId}/${Date.now()}.${ext}`;
  const r = ref(storage, filename);
  // 1) En Expo Go preferimos base64 (evita problemas de Blob/TypedArray)
  if (preferBase64) {
    try {
      const ct = mimeType || 'image/jpeg';
      await uploadString(r, imageBase64, 'base64', { contentType: ct });
    } catch (e) {
      try { console.log('STORAGE_UPLOAD_ERROR uploadString (expo-go preferred)', e?.code, e?.message, e?.customData); } catch {}
      const srv = e?.customData?.serverResponse;
      const code = e?.code || 'storage/unknown';
      const details = srv ? ` Detalle: ${srv}` : '';
      throw new Error(`Error subiendo imagen (${code}).${details}`);
    }
  } else if (imageUri) {
    let blob;
    try {
      blob = await uriToBlob(imageUri);
    } catch (err) {
      // Fallback por si el XHR falla
      try {
        blob = await (await fetch(imageUri)).blob();
      } catch (err2) {
        // Si no podemos obtener blob desde la URI, y tenemos base64, probamos vía uploadString
        if (imageBase64) {
          try {
            const ct = mimeType || 'image/jpeg';
            await uploadString(r, imageBase64, 'base64', { contentType: ct });
            blob = null;
          } catch (e) {
            try { console.log('STORAGE_UPLOAD_ERROR uploadString (fallback)', e?.code, e?.message, e?.customData); } catch {}
            const srv = e?.customData?.serverResponse;
            const code = e?.code || 'storage/unknown';
            const details = srv ? ` Detalle: ${srv}` : '';
            throw new Error(`Error subiendo imagen (${code}).${details}`);
          }
        } else {
          throw new Error(`No se pudo leer la imagen local: ${err?.message || err2?.message || 'desconocido'}`);
        }
      }
    }
    if (blob) {
      try {
        await uploadBytes(r, blob, { contentType: mimeType || 'image/jpeg' });
      } catch (e) {
        try { console.log('STORAGE_UPLOAD_ERROR uploadBytes', e?.code, e?.message, e?.customData); } catch {}
        // Fallback: intentar base64 si está disponible
        if (imageBase64) {
          try {
            const ct = mimeType || 'image/jpeg';
            await uploadString(r, imageBase64, 'base64', { contentType: ct });
          } catch (e2) {
            try { console.log('STORAGE_UPLOAD_ERROR uploadString (post-bytes)', e2?.code, e2?.message, e2?.customData); } catch {}
            const srv2 = e2?.customData?.serverResponse;
            const code2 = e2?.code || 'storage/unknown';
            const details2 = srv2 ? ` Detalle: ${srv2}` : '';
            throw new Error(`Error subiendo imagen (${code2}).${details2}`);
          }
        } else {
          const srv = e?.customData?.serverResponse;
          const code = e?.code || 'storage/unknown';
          const details = srv ? ` Detalle: ${srv}` : '';
          throw new Error(`Error subiendo imagen (${code}).${details}`);
        }
      } finally {
        try { if (blob && typeof blob.close === 'function') blob.close(); } catch {}
      }
    }
  } else if (imageBase64) {
    // 2) Sin URI: subir como base64 sin data_url
    try {
      const ct = mimeType || 'image/jpeg';
      await uploadString(r, imageBase64, 'base64', { contentType: ct });
    } catch (e) {
      try { console.log('STORAGE_UPLOAD_ERROR uploadString', e?.code, e?.message, e?.customData); } catch {}
      const srv = e?.customData?.serverResponse;
      const code = e?.code || 'storage/unknown';
      const details = srv ? ` Detalle: ${srv}` : '';
      throw new Error(`Error subiendo imagen (${code}).${details}`);
    }
  } else {
    throw new Error('No se recibió imagen para subir');
  }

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
