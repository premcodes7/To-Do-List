// Reusable SVG / CSS data-visual primitives for the trackers.
import type { ReactNode } from 'react';
import { cn } from '../utils/cn';

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/** Circular progress ring with a centered slot for content. */
export function ProgressRing({
  value,
  size = 64,
  stroke = 7,
  children,
  className,
}: {
  value: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  className?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = clamp01(value);
  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent-soft)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p)}
          style={{ stroke: 'var(--accent)', transition: 'stroke-dashoffset 700ms ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

/** Seven day-rings for the current week view. */
export function WeekRings({
  days,
  today,
  selected,
}: {
  days: { date: string; label: string; fraction: number; complete: boolean }[];
  today: string;
  selected: string;
}) {
  return (
    <div className="grid grid-cols-7 gap-1">
      {days.map((d) => {
        const isSelected = d.date === selected;
        const isToday = d.date === today;
        return (
          <div key={d.date} className="flex flex-col items-center gap-1.5" title={`${d.date}: ${Math.round(d.fraction * 100)}%`}>
            <div className={cn('rounded-full p-0.5 transition', isSelected && 'bg-[var(--accent-soft)]')}>
              <ProgressRing value={d.fraction} size={40} stroke={5}>
                <span className="text-[11px] font-bold" style={{ color: d.complete ? 'var(--accent)' : 'var(--muted)' }}>
                  {d.complete ? '✓' : Math.round(d.fraction * 100) || ''}
                </span>
              </ProgressRing>
            </div>
            <span className={cn('text-[10px] uppercase tracking-wide', isToday ? 'font-extrabold text-[var(--text)]' : 'text-[var(--muted)]')}>
              {isToday ? 'Today' : d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** 28-day heatmap (4 weeks x 7 days). Cells are intensity-scaled with the accent color. */
export function Heatmap({
  cells,
  selected,
  onPick,
}: {
  cells: { date: string; fraction: number; label: string; isToday: boolean }[];
  selected: string;
  onPick?: (date: string) => void;
}) {
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {cells.map((c) => {
        const pct = Math.round(c.fraction * 100);
        return (
          <button
            key={c.date}
            type="button"
            onClick={() => onPick?.(c.date)}
            title={`${c.label} · ${pct}%`}
            aria-label={`${c.label}, ${pct} percent complete`}
            className={cn(
              'aspect-square rounded-[0.55rem] transition hover:scale-110',
              c.date === selected && 'ring-2 ring-[var(--text)] ring-offset-2 ring-offset-[var(--card)]',
              c.isToday && 'ring-1 ring-[var(--accent)]',
            )}
            style={{
              background:
                pct === 0
                  ? 'var(--bg)'
                  : `color-mix(in srgb, var(--accent) ${Math.max(18, pct)}%, var(--bg))`,
            }}
          />
        );
      })}
    </div>
  );
}

/** Donut chart built from SVG arcs. */
export function Donut({
  segments,
  size = 120,
  stroke = 16,
  children,
}: {
  segments: { value: number; color: string; label: string }[];
  size?: number;
  stroke?: number;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0);
  let offset = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent-soft)" strokeWidth={stroke} />
        {total > 0 &&
          segments.map((s) => {
            const len = (s.value / total) * c;
            const el = (
              <circle
                key={s.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={stroke}
                strokeDasharray={`${Math.max(0, len - 2)} ${c}`}
                strokeDashoffset={-offset}
                style={{ transition: 'stroke-dasharray 600ms ease, stroke-dashoffset 600ms ease' }}
              />
            );
            offset += len;
            return el;
          })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** A water cup that fills from the bottom. */
export function Cup({ fill, index, onClick, label }: { fill: number; index: number; onClick: () => void; label: string }) {
  const full = fill >= 1;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="group relative mx-auto h-11 w-8 overflow-hidden rounded-b-xl rounded-t-[0.35rem] border-2 transition active:scale-90"
      style={{
        borderColor: full ? 'var(--accent)' : 'var(--border)',
        background: 'var(--bg)',
        animation: full ? `cup-pop 380ms ease ${index * 30}ms both` : undefined,
      }}
    >
      <span
        className="absolute inset-x-0 bottom-0 transition-[height] duration-700 ease-out"
        style={{
          height: `${fill * 100}%`,
          background: full
            ? 'linear-gradient(to top, var(--accent), color-mix(in srgb, var(--accent) 60%, white))'
            : 'color-mix(in srgb, var(--accent) 55%, transparent)',
        }}
      />
      <span className="absolute inset-x-0 top-1 text-center text-[9px] opacity-0 transition group-hover:opacity-100">+</span>
    </button>
  );
}
