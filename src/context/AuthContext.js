import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@finance/user';            // current session
const ACCOUNTS_KEY = '@finance/accounts'; // registered accounts (persist across logout)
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

  const loadAccounts = async () => {
    try {
      const raw = await AsyncStorage.getItem(ACCOUNTS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    // Migrate legacy single-user storage if present
    try {
      const legacy = await AsyncStorage.getItem(KEY);
      if (legacy) {
        const u = JSON.parse(legacy);
        if (u && u.email) return [u];
      }
    } catch {}
    return [];
  };

  const signUp = useCallback(async ({ fullName, email, password }) => {
    const u = { fullName, email, password };
    const accounts = await loadAccounts();
    const exists = accounts.some((a) => a.email === email);
    const next = exists
      ? accounts.map((a) => (a.email === email ? u : a))
      : [...accounts, u];
    await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
    await AsyncStorage.setItem(KEY, JSON.stringify(u));
    setUser(u);
    setJustSignedUp(true);
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    const accounts = await loadAccounts();
    const match = accounts.find((a) => a.email === email && a.password === password);
    if (!match) throw new Error('Invalid email or password.');
    await AsyncStorage.setItem(KEY, JSON.stringify(match));
    setUser(match);
  }, []);

  const signOut = useCallback(async () => {
    setUser(null);
    try { await AsyncStorage.removeItem(KEY); } catch {}
  }, []);

  const updateUser = useCallback(async (patch) => {
    const next = { ...(user || {}), ...patch };
    setUser(next);
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
    // Also update the matching account in the registered accounts list
    try {
      const accounts = await loadAccounts();
      const updated = accounts.map((a) => (a.email === (user?.email) ? next : a));
      await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(updated));
    } catch {}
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
