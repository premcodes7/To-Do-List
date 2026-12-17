import type { PaletteId, RadiusStyle, ShadowStyle, ThemeSettings } from '../models/types';

export interface Palette {
  id: PaletteId;
  name: string;
  blurb: string;
  dark: boolean;
  bg: string;
  card: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
}

export const PALETTES: Palette[] = [
  {
    id: 'matcha',
    name: 'Matcha Latte',
    blurb: 'Earthy greens, creamy whites',
    dark: false,
    bg: '#f3f1e7',
    card: '#fdfcf7',
    text: '#333f30',
    muted: '#7d8a74',
    accent: '#7d9b6a',
    border: '#e4e3d4',
  },
  {
    id: 'blush',
    name: 'Blush Pink',
    blurb: 'Soft rose and cocoa',
    dark: false,
    bg: '#fcf0f1',
    card: '#fffafb',
    text: '#5b3b42',
    muted: '#a6808a',
    accent: '#e0808c',
    border: '#f3dde0',
  },
  {
    id: 'terracotta',
    name: 'Warm Terracotta',
    blurb: 'Sunbaked clay and oat',
    dark: false,
    bg: '#f7ede3',
    card: '#fffaf5',
    text: '#4a2f22',
    muted: '#9a7a66',
    accent: '#c46b4b',
    border: '#efdccb',
  },
  {
    id: 'lavender',
    name: 'Lavender Haze',
    blurb: 'Dreamy violets and mist',
    dark: false,
    bg: '#f2effa',
    card: '#fcfbff',
    text: '#3b3558',
    muted: '#8a80a8',
    accent: '#8a6fc8',
    border: '#e2dcf2',
  },
  {
    id: 'minimal',
    name: 'Minimalist Dark',
    blurb: 'Charcoal, quiet and focused',
    dark: true,
    bg: '#101112',
    card: '#1b1c1e',
    text: '#f1f1ef',
    muted: '#8d9096',
    accent: '#d9d6cc',
    border: '#2c2e31',
  },
];

export const DEFAULT_THEME: ThemeSettings = {
  paletteId: 'matcha',
  accent: null,
  radius: 'soft',
  shadow: 'soft',
};

export const RADIUS_VALUES: Record<RadiusStyle, string> = {
  sharp: '0.9rem',
  soft: '1.6rem',
  round: '2.4rem',
};

export const SHADOW_VALUES: Record<ShadowStyle, string> = {
  flat: 'none',
  soft: '0 1px 2px rgba(0,0,0,.04), 0 10px 28px -14px rgba(0,0,0,.18)',
  lifted: '0 2px 6px rgba(0,0,0,.06), 0 22px 44px -18px rgba(0,0,0,.35)',
};

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** Converts theme settings into CSS custom properties applied to :root. */
export function buildCssVars(theme: ThemeSettings): Record<string, string> {
  const palette = PALETTES.find((p) => p.id === theme.paletteId) ?? PALETTES[0];
  const accent = theme.accent ?? palette.accent;
  return {
    '--bg': palette.bg,
    '--card': palette.card,
    '--text': palette.text,
    '--muted': palette.muted,
    '--border': palette.border,
    '--accent': accent,
    '--accent-soft': `color-mix(in srgb, ${accent} 16%, ${palette.card})`,
    '--on-accent': luminance(accent) > 0.6 ? '#2b2620' : '#ffffff',
    '--radius-card': RADIUS_VALUES[theme.radius],
    '--shadow-card': SHADOW_VALUES[theme.shadow],
  };
}
