import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyAtC8vHv7heL5W8-B5iCHSCktWG9DKWEro',
  authDomain: 'lista-compras-45745.firebaseapp.com',
  projectId: 'lista-compras-45745',
  storageBucket: 'lista-compras-45745.firebasestorage.app',
  messagingSenderId: '113472154234',
  appId: '1:113472154234:web:1e3cf1c359e7c3954fe9c3',
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);