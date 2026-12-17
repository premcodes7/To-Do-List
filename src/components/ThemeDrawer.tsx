import type { ReactNode } from 'react';
import { useTheme } from '../theme/ThemeProvider';
import { PALETTES } from '../theme/palettes';
import { cn } from '../utils/cn';
import { btnGhost } from './ui';

import type { RadiusStyle, ShadowStyle } from '../models/types';

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-1.5 rounded-full bg-[var(--bg)] p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            'rounded-full px-2 py-2 text-xs font-semibold transition',
            value === o.id ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-sm' : 'text-[var(--muted)] hover:text-[var(--text)]',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">{title}</h3>
      {children}
    </section>
  );
}

export function ThemeDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { theme, palette, updateTheme } = useTheme();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Theme and customization"
        className="relative flex h-full w-full max-w-sm flex-col gap-7 overflow-y-auto bg-[var(--card)] p-6 text-[var(--text)] shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold">Make it yours</h2>
            <p className="text-xs text-[var(--muted)]">Changes apply instantly and are saved on this device.</p>
          </div>
          <button type="button" className={btnGhost} onClick={onClose}>Done</button>
        </div>

        <Section title="Palette">
          <div className="grid grid-cols-1 gap-2.5">
            {PALETTES.map((p) => {
              const active = p.id === theme.paletteId;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateTheme({ paletteId: p.id, accent: null })}
                  className={cn(
                    'flex items-center gap-4 rounded-2xl border p-3 text-left transition active:scale-[0.99]',
                    active ? 'border-[var(--accent)] ring-4 ring-[var(--accent-soft)]' : 'border-[var(--border)] hover:bg-[var(--bg)]',
                  )}
                >
                  <div className="flex w-20 shrink-0 gap-1">
                    {[p.bg, p.card, p.accent].map((c) => (
                      <span key={c} className="h-8 flex-1 rounded-full border border-black/5" style={{ background: c }} />
                    ))}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{p.name}</div>
                    <div className="text-[11px] text-[var(--muted)]">{p.blurb}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </Section>

        <Section title="Accent color">
          <div className="flex items-center gap-3 rounded-2xl bg-[var(--bg)] p-3">
            <input
              type="color"
              aria-label="Custom accent color"
              value={theme.accent ?? palette.accent}
              onChange={(e) => updateTheme({ accent: e.target.value })}
              className="h-11 w-16 cursor-pointer rounded-xl border-none bg-transparent"
            />
            <div className="flex-1 text-sm">
              <div className="font-medium">{theme.accent ? 'Custom accent' : 'Palette accent'}</div>
              <div className="text-xs text-[var(--muted)]">{(theme.accent ?? palette.accent).toUpperCase()}</div>
            </div>
            {theme.accent && (
              <button type="button" className={btnGhost} onClick={() => updateTheme({ accent: null })}>Reset</button>
            )}
          </div>
        </Section>

        <Section title="Card shape">
          <Segmented<RadiusStyle>
            value={theme.radius}
            onChange={(radius) => updateTheme({ radius })}
            options={[
              { id: 'sharp', label: 'Crisp' },
              { id: 'soft', label: 'Cozy' },
              { id: 'round', label: 'Pillowy' },
            ]}
          />
        </Section>

        <Section title="Card depth">
          <Segmented<ShadowStyle>
            value={theme.shadow}
            onChange={(shadow) => updateTheme({ shadow })}
            options={[
              { id: 'flat', label: 'Flat' },
              { id: 'soft', label: 'Soft' },
              { id: 'lifted', label: 'Lifted' },
            ]}
          />
          <div
            className="flex items-center gap-3 bg-[var(--accent-soft)] p-4"
            style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-card)' }}
          >
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">✓</span>
            <div>
              <div className="text-sm font-semibold">Preview card</div>
              <div className="text-xs text-[var(--muted)]">This is how your cards will feel.</div>
            </div>
          </div>
        </Section>
      </aside>
    </div>
  );
}
