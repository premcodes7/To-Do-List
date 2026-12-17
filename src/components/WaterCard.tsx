import { useState, type FormEvent } from 'react';
import {
  Coffee,
  Droplets,
  Flame,
  GlassWater,
  Minus,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Waves,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { Card, btnGhost, btnPrimary, iconBtn, inputClass } from './ui';
import { useDb } from '../db/hooks';
import { getSetting, waterLogFor, waterMlFor } from '../db/selectors';
import { addWaterDrink, removeWaterDrink, setSetting, setWaterMl } from '../db/repository';
import { SETTING_KEYS, type WaterUnit } from '../models/types';
import { QUICK_VESSELS, stageForPercent } from '../models/haikus';
import { formatWeekday, shiftKey } from '../lib/date';
import { cn } from '../utils/cn';

const WAVE_PATH_FRONT =
  'M0 12 Q 25 2 50 12 T 100 12 T 150 12 T 200 12 T 250 12 T 300 12 T 350 12 T 400 12 V24 H0 Z';
const WAVE_PATH_BACK =
  'M0 10 Q 25 20 50 10 T 100 10 T 150 10 T 200 10 T 250 10 T 300 10 T 350 10 T 400 10 V24 H0 Z';

const GOAL_PRESETS_ML = [1500, 2000, 2500, 3000];

const VESSEL_ICONS: Record<string, typeof GlassWater> = {
  tea: Coffee,
  glass: GlassWater,
  mug: Coffee,
  bottle: Droplets,
  flask: Waves,
};

function getPacingHint(pct: number, isToday: boolean): { label: string; detail: string } {
  if (!isToday) {
    return pct >= 100
      ? { label: 'Goal completed', detail: 'Great hydration logged on this day.' }
      : { label: `${Math.round(pct)}% logged`, detail: 'Past day hydration record.' };
  }
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;
  // Waking window: 7:00 AM – 10:00 PM (15 hours)
  const expectedPct = Math.max(0, Math.min(100, ((hour - 7) / 15) * 100));
  if (pct >= 100) return { label: 'Goal achieved', detail: 'Every drop counted today.' };
  if (pct + 5 >= expectedPct) return { label: 'Right on pace', detail: 'Steady hydration rhythm.' };
  return { label: 'Gentle nudge', detail: 'A small glass now keeps you refreshed.' };
}

export function WaterCard({
  className,
  date,
  today,
  mode = 'full',
  onOpenFull,
}: {
  className?: string;
  date: string;
  today: string;
  mode?: 'compact' | 'full';
  onOpenFull?: () => void;
}) {
  const db = useDb();
  const glassMl = Math.max(50, getSetting<number>(db, SETTING_KEYS.waterGlassMl, 250));
  const goalGlasses = Math.max(1, getSetting<number>(db, SETTING_KEYS.waterGoal, 8));
  const goalMl = goalGlasses * glassMl;
  const unit = getSetting<WaterUnit>(db, SETTING_KEYS.waterUnit, 'ml');
  const aquaTint = getSetting<boolean>(db, SETTING_KEYS.waterAquaTint, true);

  const row = waterLogFor(db, date);
  const ml = waterMlFor(db, date, glassMl);
  const glasses = Math.round((ml / glassMl) * 10) / 10;
  const drinks = Array.isArray(row?.drinks) ? [...row.drinks].reverse() : [];
  const pct = Math.min(100, (ml / Math.max(1, goalMl)) * 100);
  const remainingMl = Math.max(0, goalMl - ml);

  const stage = stageForPercent(pct);
  const [verseIdx, setVerseIdx] = useState(0);
  const [rippleKey, setRippleKey] = useState(0);
  const [customMl, setCustomMl] = useState('');
  const haiku = stage.verses[verseIdx % stage.verses.length];

  // Visual water palette: calm lagoon aqua OR theme accent
  const waterMain = aquaTint ? '#3f96b8' : 'var(--accent)';
  const waterLight = aquaTint ? '#7ec8e3' : 'color-mix(in srgb, var(--accent) 55%, white)';
  const waterDeep = aquaTint ? '#266d8c' : 'color-mix(in srgb, var(--accent) 85%, black)';
  const waterSoft = aquaTint ? 'color-mix(in srgb, #3f96b8 14%, var(--card))' : 'var(--accent-soft)';

  const pour = (amountMl: number, label: string) => {
    addWaterDrink(date, amountMl, label, glassMl);
    setRippleKey((k) => k + 1);
  };

  const quickSubtract = () => {
    setWaterMl(date, Math.max(0, ml - glassMl), glassMl);
  };

  const pacing = getPacingHint(pct, date === today);

  // 7-day history for full mode
  const history = Array.from({ length: 7 }, (_, i) => {
    const d = shiftKey(date, i - 6);
    const val = waterMlFor(db, d, glassMl);
    return {
      date: d,
      label: formatWeekday(d).slice(0, 2),
      ml: val,
      pct: Math.min(100, (val / Math.max(1, goalMl)) * 100),
      hit: val >= goalMl,
    };
  });
  const avgMl = Math.round(history.reduce((s, h) => s + h.ml, 0) / history.length);
  const waterStreak = (() => {
    let s = 0;
    let cursor = waterMlFor(db, today, glassMl) >= goalMl ? today : shiftKey(today, -1);
    while (waterMlFor(db, cursor, glassMl) >= goalMl && s < 365) {
      s++;
      cursor = shiftKey(cursor, -1);
    }
    return s;
  })();

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const val = Number(customMl);
    if (!(val >= 10 && val <= 3000)) return;
    pour(val, 'Custom pour');
    setCustomMl('');
  };

  // Compact Bento card (Dashboard overview)
  if (mode === 'compact') {
    return (
      <Card
        className={className}
        title="Hydration"
        icon="💧"
        subtitle={unit === 'ml' ? `${ml.toLocaleString()} / ${goalMl.toLocaleString()} ml` : `${glasses} / ${goalGlasses} glasses`}
        right={
          onOpenFull && (
            <button type="button" onClick={onOpenFull} className={btnGhost + ' text-xs'}>
              Open <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )
        }
      >
        <div className="flex items-center gap-4">
          {/* Compact animated tumbler */}
          <div
            key={rippleKey}
            className="relative h-32 w-24 shrink-0 overflow-hidden rounded-[2rem] border-2 bg-[var(--bg)] shadow-inner"
            style={{ borderColor: aquaTint ? 'color-mix(in srgb, #3f96b8 28%, var(--border))' : 'var(--accent-soft)' }}
            role="meter"
            aria-label="Water intake"
            aria-valuenow={ml}
            aria-valuemin={0}
            aria-valuemax={goalMl}
          >
            <div
              className="absolute inset-x-0 bottom-0 transition-[height] duration-700 ease-out"
              style={{
                height: `${pct}%`,
                background: `linear-gradient(to top, ${waterDeep}, ${waterMain} 60%, ${waterLight})`,
              }}
            >
              <svg viewBox="0 0 400 24" preserveAspectRatio="none" className="wave-track-back absolute -top-3 left-0 h-5 w-[200%]" style={{ color: waterLight, opacity: 0.7 }} aria-hidden>
                <path d={WAVE_PATH_BACK} fill="currentColor" />
              </svg>
              <svg viewBox="0 0 400 24" preserveAspectRatio="none" className="wave-track absolute -top-2.5 left-0 h-5 w-[200%]" style={{ color: waterMain }} aria-hidden>
                <path d={WAVE_PATH_FRONT} fill="currentColor" />
              </svg>
            </div>
            {/* Glass specular highlight */}
            <div className="pointer-events-none absolute inset-y-3 left-2 w-1.5 rounded-full bg-white/35" aria-hidden />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className="font-serif text-2xl font-semibold leading-none tabular-nums"
                style={{ color: pct > 45 ? '#fff' : 'var(--text)', textShadow: pct > 45 ? '0 1px 6px rgba(0,0,0,.25)' : undefined }}
              >
                {Math.round(pct)}%
              </span>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <div>
              <p className="font-serif text-2xl font-semibold leading-tight tabular-nums">
                {unit === 'ml' ? `${ml.toLocaleString()} ml` : `${glasses} glasses`}
              </p>
              <p className="text-xs text-[var(--muted)]">
                {remainingMl === 0 ? 'Goal reached — calm tide' : `${remainingMl.toLocaleString()} ml left · ${pacing.label}`}
              </p>
            </div>
            {/* Poetic single-line Haiku teaser */}
            <div
              className="rounded-2xl px-3 py-2 font-serif text-xs italic leading-relaxed text-[var(--text)]"
              style={{ background: waterSoft }}
            >
              “{haiku.lines[0]} / {haiku.lines[2]}”
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className={iconBtn + ' h-9 w-9 border border-[var(--border)]'}
                onClick={quickSubtract}
                disabled={ml <= 0}
                aria-label="Subtract a glass"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-white shadow-sm transition active:scale-95"
                style={{ background: waterMain }}
                onClick={() => pour(glassMl, 'Glass')}
              >
                <Plus className="h-3.5 w-3.5" /> {glassMl} ml
              </button>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  // Full dedicated Hydration + Haiku screen
  return (
    <div className={cn('flex flex-col gap-4 md:gap-5', className)}>
      {/* Top hero row: Animated vessel + Haiku card */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 md:gap-5">
        <Card
          className="lg:col-span-7"
          title="Water Tracker"
          icon="💧"
          subtitle={`${pacing.label} · ${pacing.detail}`}
          right={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSetting(SETTING_KEYS.waterAquaTint, !aquaTint)}
                title="Switch water color between Lagoon Aqua and Theme Accent"
                className={btnGhost + ' px-2.5 py-1 text-xs'}
              >
                <Waves className="h-3.5 w-3.5" />
                {aquaTint ? 'Aqua' : 'Theme'}
              </button>
              <div className="flex rounded-full bg-[var(--bg)] p-0.5 text-xs font-semibold">
                {(['ml', 'glasses'] as WaterUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setSetting(SETTING_KEYS.waterUnit, u)}
                    className={cn(
                      'rounded-full px-2.5 py-1 capitalize transition',
                      unit === u ? 'bg-[var(--card)] text-[var(--text)] shadow-sm' : 'text-[var(--muted)]',
                    )}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          }
        >
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-stretch">
            {/* Flagship Animated Glass Vessel */}
            <div className="relative flex flex-col items-center justify-center">
              <div
                key={rippleKey}
                className={cn(
                  'relative h-64 w-44 overflow-hidden rounded-[2.8rem] border-4 bg-[var(--bg)] shadow-lg',
                  rippleKey > 0 && 'vessel-pulse',
                )}
                style={{ borderColor: aquaTint ? 'color-mix(in srgb, #3f96b8 32%, var(--border))' : 'var(--accent-soft)' }}
                role="meter"
                aria-label="Water intake gauge"
                aria-valuenow={ml}
                aria-valuemin={0}
                aria-valuemax={goalMl}
              >
                {/* Graduation tick marks */}
                {[75, 50, 25].map((mark) => (
                  <div
                    key={mark}
                    className="pointer-events-none absolute left-0 right-0 z-10 flex items-center justify-between px-3 text-[9px] font-semibold"
                    style={{
                      bottom: `${mark}%`,
                      color: pct >= mark + 4 ? 'rgba(255,255,255,0.68)' : 'var(--muted)',
                    }}
                    aria-hidden
                  >
                    <span className="h-px w-2.5 bg-current opacity-70" />
                    <span>{mark}%</span>
                    <span className="h-px w-2.5 bg-current opacity-70" />
                  </div>
                ))}

                {/* Animated liquid body */}
                <div
                  className="absolute inset-x-0 bottom-0 transition-[height] duration-700 ease-out"
                  style={{
                    height: `${pct}%`,
                    background: `linear-gradient(to top, ${waterDeep} 0%, ${waterMain} 60%, ${waterLight} 100%)`,
                  }}
                >
                  {/* Back drifting wave */}
                  <svg
                    viewBox="0 0 400 24"
                    preserveAspectRatio="none"
                    className="wave-track-back absolute -top-3.5 left-0 h-6 w-[200%]"
                    style={{ color: waterLight, opacity: 0.65 }}
                    aria-hidden
                  >
                    <path d={WAVE_PATH_BACK} fill="currentColor" />
                  </svg>
                  {/* Front drifting wave */}
                  <svg
                    viewBox="0 0 400 24"
                    preserveAspectRatio="none"
                    className="wave-track absolute -top-2.5 left-0 h-6 w-[200%]"
                    style={{ color: waterMain }}
                    aria-hidden
                  >
                    <path d={WAVE_PATH_FRONT} fill="currentColor" />
                  </svg>
                  {/* Gentle rising bubbles */}
                  {pct > 12 && (
                    <>
                      <span className="bubble left-[22%] h-2 w-2" style={{ animationDelay: '0s' }} aria-hidden />
                      <span className="bubble left-[58%] h-3 w-3" style={{ animationDelay: '1.1s' }} aria-hidden />
                      <span className="bubble left-[76%] h-1.5 w-1.5" style={{ animationDelay: '2.2s' }} aria-hidden />
                    </>
                  )}
                </div>

                {/* Specular glass reflections */}
                <div className="pointer-events-none absolute inset-y-5 left-3.5 z-10 w-2.5 rounded-full bg-white/30" aria-hidden />
                <div className="pointer-events-none absolute bottom-6 left-7 z-10 h-14 w-1 rounded-full bg-white/20" aria-hidden />

                {/* Central metric readout */}
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-2 text-center">
                  <span
                    className="font-serif text-5xl font-semibold leading-none tabular-nums"
                    style={{
                      color: pct > 48 ? '#ffffff' : 'var(--text)',
                      textShadow: pct > 48 ? '0 2px 10px rgba(0,0,0,0.28)' : undefined,
                    }}
                  >
                    {Math.round(pct)}%
                  </span>
                  <span
                    className="mt-2 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                    style={{
                      background: pct > 48 ? 'rgba(255,255,255,0.22)' : 'var(--card)',
                      color: pct > 48 ? '#ffffff' : 'var(--muted)',
                    }}
                  >
                    {unit === 'ml' ? `${ml.toLocaleString()} ml` : `${glasses} / ${goalGlasses}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Right controls column */}
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-[var(--bg)] p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-[var(--muted)]">Drank today</p>
                  <p className="mt-1 font-serif text-2xl font-semibold tabular-nums">
                    {unit === 'ml' ? `${ml.toLocaleString()} ml` : `${glasses} gl`}
                  </p>
                  <p className="text-[11px] text-[var(--muted)]">of {unit === 'ml' ? `${goalMl.toLocaleString()} ml` : `${goalGlasses} glasses`}</p>
                </div>
                <div className="rounded-2xl bg-[var(--bg)] p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-[var(--muted)]">Remaining</p>
                  <p className="mt-1 font-serif text-2xl font-semibold tabular-nums">
                    {remainingMl === 0 ? 'Done!' : unit === 'ml' ? `${remainingMl.toLocaleString()} ml` : `${Math.round((remainingMl / glassMl) * 10) / 10} gl`}
                  </p>
                  <p className="text-[11px] text-[var(--muted)]">{waterStreak > 0 ? `${waterStreak}-day goal streak` : 'Start a streak today'}</p>
                </div>
              </div>

              {/* Quick pour vessels */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">Quick pour</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {QUICK_VESSELS.map((v) => {
                    const Icon = VESSEL_ICONS[v.id] ?? Droplets;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => pour(v.ml, v.label)}
                        className="flex flex-col items-start gap-1 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-left transition hover:border-transparent hover:brightness-95 active:scale-95"
                      >
                        <div className="flex w-full items-center justify-between">
                          <Icon className="h-4 w-4" style={{ color: waterMain }} />
                          <span className="text-xs font-bold tabular-nums" style={{ color: waterMain }}>+{v.ml}ml</span>
                        </div>
                        <span className="text-xs font-semibold text-[var(--text)]">{v.label}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={quickSubtract}
                    disabled={ml <= 0}
                    className="flex flex-col items-start gap-1 rounded-2xl border border-dashed border-[var(--border)] bg-transparent px-3 py-2.5 text-left transition hover:bg-[var(--bg)] active:scale-95 disabled:opacity-40"
                  >
                    <div className="flex w-full items-center justify-between">
                      <Minus className="h-4 w-4 text-[var(--muted)]" />
                      <span className="text-xs font-semibold text-[var(--muted)]">−{glassMl}ml</span>
                    </div>
                    <span className="text-xs font-medium text-[var(--muted)]">Remove cup</span>
                  </button>
                </div>
              </div>

              {/* Custom amount input */}
              <form className="flex gap-2" onSubmit={handleCustomSubmit}>
                <input
                  className={inputClass}
                  type="number"
                  min={10}
                  max={3000}
                  placeholder="Custom ml (e.g. 420)"
                  value={customMl}
                  onChange={(e) => setCustomMl(e.target.value)}
                />
                <button
                  type="submit"
                  className={btnPrimary + ' shrink-0 text-white'}
                  style={{ background: waterMain }}
                  disabled={!customMl || Number(customMl) < 10}
                >
                  <Plus className="h-4 w-4" /> Log
                </button>
              </form>
            </div>
          </div>
        </Card>

        {/* Hydration Haiku Companion Card */}
        <Card
          className="relative overflow-hidden lg:col-span-5"
          style={{ background: waterSoft }}
        >
          <div className="flex h-full flex-col justify-between gap-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  <Sparkles className="h-3.5 w-3.5" style={{ color: waterMain }} />
                  Hydration Haiku · {stage.label}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">{haiku.mood}</p>
              </div>
              <button
                type="button"
                onClick={() => setVerseIdx((i) => i + 1)}
                className={btnGhost + ' bg-[var(--card)]/70 px-3 py-1 text-xs'}
                aria-label="Show next haiku verse"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Next
              </button>
            </div>

            <div className="my-auto flex flex-col gap-2 py-4">
              {haiku.lines.map((line, idx) => (
                <p
                  key={line}
                  className="font-serif text-2xl italic leading-snug tracking-tight text-[var(--text)] md:text-[1.65rem]"
                  style={{ paddingLeft: idx === 1 ? '0.9rem' : idx === 2 ? '1.8rem' : 0 }}
                >
                  {line}
                </p>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border)]/60 pt-3">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-[var(--muted)]">
                <span className="rounded-full bg-[var(--card)]/80 px-2 py-0.5">5</span>
                <span className="rounded-full bg-[var(--card)]/80 px-2 py-0.5">7</span>
                <span className="rounded-full bg-[var(--card)]/80 px-2 py-0.5">5</span>
                <span className="ml-1">syllables</span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: waterMain }}>
                <Flame className="h-3.5 w-3.5" /> {waterStreak}d streak
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Bottom row: 7-day history + Today's drink log + Daily goal presets */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 md:gap-5">
        <Card
          className="lg:col-span-7"
          title="Last 7 Days"
          icon="📊"
          subtitle={`Daily average: ${avgMl.toLocaleString()} ml · Goal: ${goalMl.toLocaleString()} ml`}
        >
          <div className="relative pt-4">
            {/* Dashed goal line */}
            <div className="pointer-events-none absolute inset-x-0 top-4 z-0 border-t border-dashed border-[var(--muted)]/40" aria-hidden>
              <span className="absolute -top-4 right-0 text-[10px] font-semibold text-[var(--muted)]">Goal</span>
            </div>
            <div className="relative z-10 grid h-40 grid-cols-7 items-end gap-2.5 pt-2">
              {history.map((h) => (
                <div key={h.date} className="flex h-full flex-col items-center justify-end gap-2" title={`${h.date}: ${h.ml.toLocaleString()} ml`}>
                  <span className="text-[10px] font-semibold tabular-nums text-[var(--muted)]">
                    {h.ml > 0 ? `${Math.round(h.ml / 100) / 10}L` : '—'}
                  </span>
                  <div className="relative flex h-28 w-full max-w-[38px] items-end overflow-hidden rounded-full bg-[var(--bg)]">
                    <div
                      className="w-full rounded-full transition-[height] duration-700 ease-out"
                      style={{
                        height: `${h.pct}%`,
                        background: h.hit ? waterMain : `color-mix(in srgb, ${waterMain} 55%, var(--bg))`,
                      }}
                    />
                  </div>
                  <span className={cn('text-[11px] font-medium', h.date === date ? 'font-bold text-[var(--text)]' : 'text-[var(--muted)]')}>
                    {h.date === today ? 'Today' : h.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--bg)] p-3">
            <span className="text-xs font-medium text-[var(--muted)]">Goal presets</span>
            <div className="flex flex-wrap gap-1.5">
              {GOAL_PRESETS_ML.map((preset) => {
                const glassesPreset = Math.round(preset / glassMl);
                const active = Math.abs(goalMl - preset) < 120;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSetting(SETTING_KEYS.waterGoal, Math.max(1, glassesPreset))}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-semibold transition',
                      active ? 'text-white shadow-sm' : 'bg-[var(--card)] text-[var(--text)] hover:opacity-80',
                    )}
                    style={active ? { background: waterMain } : undefined}
                  >
                    {preset / 1000}L
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        <Card
          className="lg:col-span-5"
          title="Pour Log"
          icon="🕒"
          subtitle={drinks.length ? `${drinks.length} pour${drinks.length === 1 ? '' : 's'} logged on this day` : 'Tap any quick pour vessel above'}
        >
          <ul className="flex max-h-60 flex-col gap-2 overflow-y-auto pr-1">
            {drinks.length === 0 && (
              <li className="rounded-2xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--muted)]">
                No individual pours logged yet today.
              </li>
            )}
            {drinks.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-2xl bg-[var(--bg)] px-3.5 py-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white" style={{ background: waterMain }}>
                  <Droplets className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{d.label}</p>
                  <p className="flex items-center gap-1 text-[11px] text-[var(--muted)]">
                    <Clock className="h-3 w-3" /> {d.time}
                  </p>
                </div>
                <span className="text-sm font-bold tabular-nums" style={{ color: waterMain }}>
                  +{d.ml} ml
                </span>
                <button
                  type="button"
                  className={iconBtn}
                  onClick={() => removeWaterDrink(date, d.id, glassMl)}
                  aria-label={`Remove ${d.label}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
