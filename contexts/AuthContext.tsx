'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, db } from '@/lib/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  User as FirebaseUser,
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc,
  addDoc,
  collection,
  serverTimestamp,
} from 'firebase/firestore';

export type Role = 'student' | 'institute';

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  isPremium: boolean;
  quizzesGenerated: number;
  // Institute specific
  referralCode?: string;
  earnings?: number;
  referredStudentsCount?: number;
  institutionName?: string;
  institutionAddress?: string;
  // Student specific
  referredBy?: string;
};

// Normalize and backfill user data so that all required
// `User` fields are present even if older Firestore docs
// are missing some of them.
const buildUserFromSources = (
  firebaseUser: FirebaseUser,
  firestoreData?: Partial<User> | null
): User => {
  const data = (firestoreData ?? {}) as Partial<User>;

  const email = (data.email ?? firebaseUser.email ?? '').trim();
  const name =
    (data.name ?? firebaseUser.displayName ?? '').trim() || 'User';

  const role: Role = (data.role as Role) ?? 'student';
  const isPremium = data.isPremium ?? false;
  const quizzesGenerated = data.quizzesGenerated ?? 0;

  return {
    id: firebaseUser.uid,
    email,
    name,
    role,
    isPremium,
    quizzesGenerated,
    referralCode: data.referralCode,
    earnings: data.earnings,
    referredStudentsCount: data.referredStudentsCount,
    institutionName: data.institutionName,
    institutionAddress: data.institutionAddress,
    referredBy: data.referredBy,
  };
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string, role: Role, referralCode?: string, institutionName?: string, institutionAddress?: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => {},
  signup: async () => {},
  loginWithGoogle: async () => {},
  updateUser: async () => {},
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          // Fetch additional user metadata from Firestore
          const docRef = doc(db, 'users', firebaseUser.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            const normalizedUser = buildUserFromSources(
              firebaseUser,
              docSnap.data() as Partial<User>
            );
            setUser(normalizedUser);
          } else {
            // Failsafe: if doc is missing for some reason
            setUser(null);
          }
        } catch (error: unknown) {
          const errMessage = (error as Error).message || '';
          if (!errMessage.includes('offline') && !errMessage.includes('network')) {
             console.warn("Failed to sync latest profile from Firestore:", error);
          }
          // If Firestore is blocked (e.g. adblocker) or offline, fallback to basic user details
          // This prevents forcing the user into a logged-out state when they have a valid Auth session.
          setUser({
            id: firebaseUser.uid,
            email: firebaseUser.email || '',
            name: firebaseUser.displayName || 'Offline User',
            role: 'student', // Safe fallback
            isPremium: false,
            quizzesGenerated: 0
          });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    if (!password) throw new Error("Password is required for login.");
    // This will trigger the onAuthStateChanged listener to fetch the profile
    const credential = await signInWithEmailAndPassword(auth, email, password);

    // Persist login activity in Firestore
    const firebaseUser = credential.user;
    if (firebaseUser?.uid) {
      try {
        await addDoc(collection(db, 'users', firebaseUser.uid, 'activity'), {
          type: 'login',
          method: 'password',
          timestamp: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Failed to record login activity', error);
      }
    }
  };

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const firebaseUser = result.user;

    // Ensure a Firestore profile exists or is updated
    const userRef = doc(db, 'users', firebaseUser.uid);
    const existingSnap = await getDoc(userRef);

    const existingData = existingSnap.exists()
      ? (existingSnap.data() as Partial<User>)
      : ({
          email: firebaseUser.email || '',
          name: firebaseUser.displayName || 'Google User',
          role: 'student' as Role,
          isPremium: false,
          quizzesGenerated: 0,
        } as Partial<User>);

    const normalizedUser = buildUserFromSources(firebaseUser, existingData);

    const { id: _omitId, ...profileForFirestore } = normalizedUser;
    await setDoc(userRef, profileForFirestore, { merge: true });
    setUser(normalizedUser);

    // Persist login activity in Firestore
    try {
      await addDoc(collection(db, 'users', firebaseUser.uid, 'activity'), {
        type: 'login',
        method: 'google',
        timestamp: serverTimestamp(),
      });
    } catch (error) {
      console.warn('Failed to record Google login activity', error);
    }
  };

  const signup = async (email: string, password: string, name: string, role: Role, referralCode?: string, institutionName?: string, institutionAddress?: string) => {
    // Attempt to create the user in Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    const baseUser: Record<string, unknown> = {
      email,
      name,
      role,
      isPremium: false,
      quizzesGenerated: 0,
    };

    if (institutionName) baseUser.institutionName = institutionName;
    if (institutionAddress) baseUser.institutionAddress = institutionAddress;

    if (role === 'institute') {
      baseUser.referralCode = 'QG' + Math.random().toString(36).substring(2, 6).toUpperCase();
      baseUser.earnings = 0;
      baseUser.referredStudentsCount = 0;
    } else if (role === 'student' && referralCode) {
      baseUser.referredBy = referralCode.toUpperCase();
      
      // Note: In an ideal scenario, incrementing the institute's count should be done
      // via a Firebase Cloud Function for security, but we do it client-side for this MVP
    }

    // Save the new user record in Firestore
    await setDoc(doc(db, 'users', firebaseUser.uid), baseUser);
    
    setUser({ id: firebaseUser.uid, ...baseUser } as User);

    // Persist signup activity in Firestore
    try {
      await addDoc(collection(db, 'users', firebaseUser.uid, 'activity'), {
        type: 'signup',
        role,
        timestamp: serverTimestamp(),
      });
    } catch (error) {
      console.warn('Failed to record signup activity', error);
    }
  };

  const updateUser = async (updates: Partial<User>) => {
    if (!user) return;
    
    // Optimistic UI update
    const updatedUser = { ...user, ...updates };
    setUser(updatedUser);
    
    // Commit to Firestore
    const userRef = doc(db, 'users', user.id);
    await updateDoc(userRef, updates);
  };

  const logout = async () => {
    if (user?.id) {
      try {
        await addDoc(collection(db, 'users', user.id, 'activity'), {
          type: 'logout',
          timestamp: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Failed to record logout activity', error);
      }
    }

    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, loginWithGoogle, updateUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
