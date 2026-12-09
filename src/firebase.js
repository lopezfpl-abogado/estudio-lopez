// Conexión con Firebase (proyecto portal-estudio).
// Estos datos son públicos por diseño: la información la protegen
// las reglas de seguridad cargadas en Firestore.
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyAUG6qZA3hkIozgU6e7PvTpHthJotVgBbI',
  authDomain: 'portal-estudio.firebaseapp.com',
  projectId: 'portal-estudio',
  storageBucket: 'portal-estudio.firebasestorage.app',
  messagingSenderId: '556975744938',
  appId: '1:556975744938:web:2c2440c2db9099c5932dd3',
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
