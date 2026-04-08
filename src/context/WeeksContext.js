import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@finance/weeks';
const WeeksContext = createContext(null);

const addDays = (iso, n) => {
  const d = new Date(iso);
  d.setDate(d.getDate() + n);
  return d.toISOString();
};

export function WeeksProvider({ children }) {
  const [weeks, setWeeks] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setWeeks(JSON.parse(raw));
      } catch {}
      setLoaded(true);
    })();
  }, []);

  const persist = useCallback(async (next) => {
    setWeeks(next);
    try { await AsyncStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  }, []);

  const addWeek = useCallback((from, till) => {
    const fromIso = new Date(from).toISOString();
    const tillIso = till ? new Date(till).toISOString() : addDays(fromIso, 6);
    const item = { id: Date.now().toString() + Math.random().toString(36).slice(2, 6), from: fromIso, till: tillIso };
    persist([item, ...weeks]);
    return item;
  }, [weeks, persist]);

  const deleteWeek = useCallback((id) => {
    persist(weeks.filter((w) => w.id !== id));
  }, [weeks, persist]);

  return (
    <WeeksContext.Provider value={{ weeks, loaded, addWeek, deleteWeek }}>
      {children}
    </WeeksContext.Provider>
  );
}

export const useWeeks = () => useContext(WeeksContext);
