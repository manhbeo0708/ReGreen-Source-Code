import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const light = {
  mode: 'light',
  primary: '#2f9e44',
  primaryDark: '#1b6b2f',
  bg: '#ffffff',
  bgSoft: '#f2f7f3',
  text: '#1f2937',
  card: '#ffffff',
  border: '#e5e7eb'
};

export const dark = {
  mode: 'dark',
  primary: '#2f9e44',
  primaryDark: '#124d25',
  bg: '#0b1220',
  bgSoft: '#111827',
  text: '#e5e7eb',
  card: '#161f2e',
  border: '#202a3a'
};

const THEME_KEY = 'app-theme-v1';

const ThemeCtx = createContext(null);

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const v = await AsyncStorage.getItem(THEME_KEY);
        if (v) setIsDark(v === 'dark');
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try { await AsyncStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light'); } catch {}
    })();
  }, [isDark]);

  const toggleTheme = () => setIsDark(v => !v);
  const colors = isDark ? dark : light;

  return <ThemeCtx.Provider value={{ isDark, toggleTheme, colors }}>{children}</ThemeCtx.Provider>;
}

export const useAppTheme = () => useContext(ThemeCtx);
