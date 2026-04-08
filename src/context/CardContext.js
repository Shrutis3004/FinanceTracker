import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@finance/cards';
const CardContext = createContext(null);

export function CardProvider({ children }) {
  const [cards, setCards] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setCards(JSON.parse(raw));
      } catch {}
      setLoaded(true);
    })();
  }, []);

  const persist = useCallback(async (next) => {
    setCards(next);
    try { await AsyncStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  }, []);

  const addCard = useCallback((card) => {
    const item = { id: Date.now().toString(), ...card };
    persist([item, ...cards]);
  }, [cards, persist]);

  const deleteCard = useCallback((id) => {
    persist(cards.filter((c) => c.id !== id));
  }, [cards, persist]);

  return (
    <CardContext.Provider value={{ cards, loaded, addCard, deleteCard }}>
      {children}
    </CardContext.Provider>
  );
}

export const useCards = () => useContext(CardContext);
