import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
} from '../firebase';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authLoading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const verifiedEmail = nextUser.emailVerified && nextUser.email?.toLowerCase();
      if (verifiedEmail === BOOTSTRAPPED_ADMIN_EMAIL) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminSnap.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      console.error('Firebase Google Sign-In Error:', error);
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      const rawMessage = error instanceof Error ? error.message : String(error);
      const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Log masuk Google dibatalkan.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Tetingkap pop-up disekat pelayar. Sila benarkan pop-up atau buka aplikasi dalam tab baharu. [auth/popup-blocked]'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Domain "${currentHost}" belum dibenarkan di Firebase Console (Authentication → Settings → Authorized domains). Masukkan hostname sahaja tanpa "https://". [auth/unauthorized-domain]`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Google Sign-In belum diaktifkan di Firebase Console (Authentication → Sign-in method → Google). [auth/operation-not-allowed]'
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Rangkaian terputus. Sila semak sambungan internet anda. [auth/network-request-failed]');
      } else if (code === 'auth/web-storage-unsupported') {
        setAuthError(
          'Pelayar menyekat storan/kuki pihak ketiga (biasanya dalam iframe atau mod peribadi). Cuba buka aplikasi dalam tab baharu. [auth/web-storage-unsupported]'
        );
      } else if (code === 'auth/api-key-not-valid.-please-pass-a-valid-api-key.' || code === 'auth/invalid-api-key') {
        setAuthError(`API key Firebase tidak sah atau disekat referrer. [${code}]`);
      } else {
        setAuthError(
          `Log masuk Google gagal (${code || rawMessage || 'unknown'}). Semak Authorized domains & Google provider di Firebase Console.`
        );
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signOut(auth);
      setIsAdmin(false);
    } catch {
      setAuthError('Gagal log keluar. Sila cuba semula.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        authLoading,
        authError,
        signInWithGoogle,
        signOutUser,
        clearAuthError,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase mesti digunakan dalam <FirebaseProvider>.');
  }
  return ctx;
}
