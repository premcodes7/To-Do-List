import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useDb } from '../db/hooks';
import { getSetting } from '../db/selectors';
import { setSetting } from '../db/repository';
import { SETTING_KEYS, type ThemeSettings } from '../models/types';
import { DEFAULT_THEME, PALETTES, buildCssVars, type Palette } from './palettes';

interface ThemeContextValue {
  theme: ThemeSettings;
  palette: Palette;
  updateTheme: (patch: Partial<ThemeSettings>) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Theme is persisted in the local database, so it survives reloads and backups. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const db = useDb();
  const stored = getSetting<Partial<ThemeSettings>>(db, SETTING_KEYS.theme, {});
  const theme: ThemeSettings = { ...DEFAULT_THEME, ...stored };
  const palette = PALETTES.find((p) => p.id === theme.paletteId) ?? PALETTES[0];
  const vars = buildCssVars(theme);
  const varsKey = JSON.stringify(vars);

  useEffect(() => {
    const root = document.documentElement;
    Object.entries(JSON.parse(varsKey) as Record<string, string>).forEach(([k, v]) =>
      root.style.setProperty(k, v),
    );
    root.dataset.theme = palette.dark ? 'dark' : 'light';
  }, [varsKey, palette.dark]);

  const updateTheme = (patch: Partial<ThemeSettings>) => {
    setSetting(SETTING_KEYS.theme, { ...theme, ...patch });
  };

  return (
    <ThemeContext.Provider value={{ theme, palette, updateTheme }}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
