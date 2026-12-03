import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'daiduong-theme';
let animTimer = 0;

/** Day / Night theme, stored as the `night` class on <html> and persisted in localStorage. */
export function useTheme() {
  const [night, setNight] = useState(() => document.documentElement.classList.contains('night'));

  useEffect(() => {
    document.documentElement.classList.toggle('night', night);
    try {
      localStorage.setItem(STORAGE_KEY, night ? 'night' : 'day');
    } catch {
      // storage unavailable (private mode etc.) — theme still works for this visit
    }
  }, [night]);

  const toggle = useCallback(() => {
    // Let colours ease over for the switch only (so hover effects stay snappy).
    const root = document.documentElement;
    root.classList.add('theme-anim');
    window.clearTimeout(animTimer);
    animTimer = window.setTimeout(() => root.classList.remove('theme-anim'), 700);
    setNight((n) => !n);
  }, []);
  return { night, toggle };
}
