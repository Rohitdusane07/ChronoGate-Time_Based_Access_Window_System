import { createContext, useContext, useEffect, useState } from 'react';
import { read, save, remove, STORAGE_KEYS } from '@/utils/storage';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => read(STORAGE_KEYS.theme, 'dark'));

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    save(STORAGE_KEYS.theme, theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  const resetTheme = () => {
    remove(STORAGE_KEYS.theme);
    setTheme('dark');
  };

  return (
    <ThemeContext.Provider value={{ theme, isDark: theme === 'dark', toggleTheme, resetTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
