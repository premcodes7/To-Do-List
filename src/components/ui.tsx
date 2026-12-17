import type { CSSProperties, ReactNode } from 'react';
import { cn } from '../utils/cn';

export const inputClass =
  'w-full min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)] outline-none transition focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent-soft)]';

export const btnPrimary =
  'inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)] shadow-sm transition hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40';

export const btnGhost =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-transparent px-3.5 py-1.5 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--accent-soft)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40';

export const iconBtn =
  'grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--text)] disabled:opacity-30';

interface CardProps {
  className?: string;
  style?: CSSProperties;
  title?: string;
  subtitle?: string;
  icon?: string;
  right?: ReactNode;
  children: ReactNode;
}

export function Card({ className, style, title, subtitle, icon, right, children }: CardProps) {
  return (
    <section
      className={cn('flex min-w-0 flex-col gap-4 bg-[var(--card)] p-5 md:p-6', className)}
      style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-card)', ...style }}
    >
      {(title || right) && (
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="flex items-center gap-2 font-serif text-lg font-semibold tracking-tight text-[var(--text)]">
                {icon && <span aria-hidden>{icon}</span>}
                {title}
              </h2>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-[var(--muted)]">{subtitle}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function ProgressBar({
  percent,
  className,
  color,
}: {
  percent: number;
  className?: string;
  color?: string;
}) {
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div
      className={cn('h-2.5 w-full overflow-hidden rounded-full bg-[var(--accent-soft)]', className)}
      role="progressbar"
      aria-valuenow={Math.round(p)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${p}%`, background: color ?? 'var(--accent)' }}
      />
    </div>
  );
}

export const money = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });
