import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@finance/user';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [justSignedUp, setJustSignedUp] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setUser(JSON.parse(raw));
      } catch {}
      setLoaded(true);
    })();
  }, []);

  const signUp = useCallback(async ({ fullName, email, password }) => {
    const u = { fullName, email, password };
    setUser(u);
    setJustSignedUp(true);
    await AsyncStorage.setItem(KEY, JSON.stringify(u));
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) throw new Error('No account found. Please sign up first.');
    const u = JSON.parse(raw);
    if (u.email !== email || u.password !== password) throw new Error('Invalid email or password.');
    setUser(u);
  }, []);

  const signOut = useCallback(async () => {
    setUser(null);
  }, []);

  const updateUser = useCallback(async (patch) => {
    const next = { ...(user || {}), ...patch };
    setUser(next);
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  }, [user]);

  return (
    <AuthContext.Provider value={{
      user, loaded, signUp, signIn, signOut, updateUser,
      justSignedUp, clearJustSignedUp: () => setJustSignedUp(false),
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
