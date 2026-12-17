/// <reference types="vite/client" />
// Developer-controlled brand logo.
// Place your final logo at src/assets/logo.png (or .jpg / .jpeg / .svg / .webp).
// It is bundled into the app at build time and shown in the header and browser tab.
// If no file is present, the default leaf emblem is used.

const logos = import.meta.glob('../assets/logo.{png,jpg,jpeg,svg,webp}', {
  eager: true,
  query: '?inline',
  import: 'default',
}) as Record<string, string>;

export const LOGO_SRC: string | null = Object.values(logos)[0] ?? null;
