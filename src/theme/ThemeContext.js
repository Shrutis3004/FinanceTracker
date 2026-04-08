import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';

const THEMES = {
  dark: {
    bg: '#0E0E14',
    card: '#15151E',
    card2: '#1B1B26',
    text: '#FFFFFF',
    subtext: '#8A8A9B',
    border: '#22222F',
    accent: '#3BA8D4',
    accent2: '#62c1e5',
    income: '#2DD4BF',
    expense: '#FF5C7A',
    gradient: ['#0B3B36', '#0F6E66', '#2DD4BF'],
    cardGradient: ['#3BA8D4', '#62c1e5'],
  },
  light: {
    bg: '#F6F7FB',
    card: '#FFFFFF',
    card2: '#F0F1F7',
    text: '#0B0B12',
    subtext: '#6B6B7B',
    border: '#E5E7EE',
    accent: '#3BA8D4',
    accent2: '#62c1e5',
    income: '#1BBF77',
    expense: '#E53E5E',
    gradient: ['#1FA89E', '#126E6A', '#0F3D3A'],
    cardGradient: ['#E91E63', '#7C4DFF'],
  },
};

const ThemeContext = createContext({ mode: 'dark', theme: THEMES.dark, toggle: () => {}, setAccent: () => {} });
const KEY = '@finance/theme';
const ACCENT_KEY = '@finance/accent';
const DEFAULT_ACCENT = '#3BA8D4';

export function ThemeProvider({ children }) {
  const sys = useColorScheme();
  const [mode, setMode] = useState(sys === 'light' ? 'light' : 'dark');
  const [accent, setAccentState] = useState(DEFAULT_ACCENT);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v === 'light' || v === 'dark') setMode(v); });
    AsyncStorage.getItem(ACCENT_KEY).then((v) => { if (v) setAccentState(v); });
  }, []);

  const value = useMemo(() => {
    const base = THEMES[mode];
    return {
      mode,
      theme: { ...base, accent, accent2: accent },
      toggle: () => {
        const next = mode === 'dark' ? 'light' : 'dark';
        setMode(next);
        AsyncStorage.setItem(KEY, next);
      },
      setAccent: (c) => {
        setAccentState(c);
        AsyncStorage.setItem(ACCENT_KEY, c);
      },
    };
  }, [mode, accent]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
