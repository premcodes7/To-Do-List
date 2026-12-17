import { useState } from 'react';
import { Card, btnGhost, btnPrimary, iconBtn, inputClass } from './ui';
import { Heatmap, ProgressRing, WeekRings } from './visuals';
import { useDb } from '../db/hooks';
import { activeHabits, completionByDate, currentStreak, isHabitDone } from '../db/selectors';
import { addHabit, archiveHabit, toggleHabit } from '../db/repository';
import { formatWeekday, formatShortDate, shiftKey } from '../lib/date';
import { cn } from '../utils/cn';

export function HabitsCard({ className, date, today }: { className?: string; date: string; today: string }) {
  const db = useDb();
  const habits = activeHabits(db);
  const total = habits.length;
  const completion = completionByDate(db);
  const doneCount = habits.filter((h) => isHabitDone(db, date, h.id)).length;
  const dayFraction = total ? doneCount / total : 0;
  const streak = currentStreak(completion, total, today);

  const fractionOf = (d: string) => (total ? Math.min(1, (completion.get(d) ?? 0) / total) : 0);

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = shiftKey(date, i - 6);
    return { date: d, label: formatWeekday(d).slice(0, 2), fraction: fractionOf(d), complete: fractionOf(d) >= 1 };
  });

  const heat = Array.from({ length: 28 }, (_, i) => {
    const d = shiftKey(today, i - 27);
    return { date: d, fraction: fractionOf(d), label: formatShortDate(d), isToday: d === today };
  });
  const perfectDays = heat.filter((c) => c.fraction >= 1).length;

  const [editing, setEditing] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState('✨');

  return (
    <Card
      className={className}
      title="Non-negotiables"
      icon="🔥"
      subtitle="3–5 habits you protect every day"
      right={
        <button type="button" className={btnGhost} onClick={() => setEditing((e) => !e)}>
          {editing ? 'Done' : 'Edit'}
        </button>
      }
    >
      {/* Hero: daily ring + live streak */}
      <div className="flex items-center gap-5 rounded-3xl bg-[var(--bg)] p-4">
        <ProgressRing value={dayFraction} size={84} stroke={9}>
          <div className="text-center leading-none">
            <div className="font-serif text-xl font-semibold">{doneCount}</div>
            <div className="text-[10px] text-[var(--muted)]">of {total}</div>
          </div>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-4xl font-semibold leading-none tabular-nums">{streak}</span>
            <span className="text-lg" aria-hidden>{streak > 0 ? '🔥' : '🌱'}</span>
          </div>
          <p className="mt-1 text-xs uppercase tracking-wider text-[var(--muted)]">
            {streak === 1 ? 'day streak' : 'day streak'}
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {dayFraction >= 1
              ? 'All done for this day. Lovely work!'
              : `${total - doneCount} to go for this day`}
          </p>
        </div>
      </div>

      {/* 7-day rings */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">This week</p>
          <p className="text-[11px] text-[var(--muted)]">{week.filter((w) => w.complete).length}/7 perfect</p>
        </div>
        <WeekRings days={week} today={today} selected={date} />
      </div>

      {/* 28-day heatmap */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">Last 4 weeks</p>
          <p className="text-[11px] text-[var(--muted)]">{perfectDays} perfect days</p>
        </div>
        <Heatmap cells={heat} selected={date} />
        <div className="flex items-center justify-end gap-1.5 text-[10px] text-[var(--muted)]">
          Less
          {[0.18, 0.45, 0.72, 1].map((f) => (
            <span key={f} className="h-3 w-3 rounded-[0.3rem]" style={{ background: `color-mix(in srgb, var(--accent) ${f * 100}%, var(--bg))` }} />
          ))}
          More
        </div>
      </div>

      {/* Checklist */}
      <ul className="space-y-2">
        {habits.map((h) => {
          const done = isHabitDone(db, date, h.id);
          return (
            <li key={h.id} className="flex items-center gap-2">
              <label className="flex flex-1 cursor-pointer items-center gap-3 rounded-2xl bg-[var(--bg)] px-3.5 py-3 transition hover:bg-[var(--accent-soft)]">
                <input type="checkbox" className="sr-only" checked={done} onChange={() => toggleHabit(date, h.id)} />
                <span
                  className={cn(
                    'grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-xs font-bold transition-transform',
                    done ? 'scale-100 border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]' : 'scale-95 border-[var(--muted)]',
                  )}
                  aria-hidden
                >
                  {done ? '✓' : ''}
                </span>
                <span className="text-lg" aria-hidden>{h.emoji}</span>
                <span className={cn('flex-1 text-sm font-medium', done && 'text-[var(--muted)] line-through')}>{h.name}</span>
              </label>
              {editing && (
                <button
                  type="button"
                  className={iconBtn}
                  onClick={() => archiveHabit(h.id)}
                  disabled={total <= 3}
                  aria-label={`Remove ${h.name}`}
                  title={total <= 3 ? 'Keep at least 3 habits' : 'Remove habit'}
                >
                  ✕
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {editing && (
        <form
          className="flex flex-col gap-2 rounded-2xl bg-[var(--bg)] p-3 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (total >= 5 || !newName.trim()) return;
            addHabit(newName, newEmoji.trim().slice(0, 2));
            setNewName('');
          }}
        >
          <input className={cn(inputClass, 'w-16 flex-none text-center')} value={newEmoji} maxLength={2} onChange={(e) => setNewEmoji(e.target.value)} aria-label="Habit emoji" />
          <input className={inputClass} placeholder={total >= 5 ? 'Maximum of 5 habits reached' : 'New habit, e.g. Stretch'} value={newName} maxLength={40} disabled={total >= 5} onChange={(e) => setNewName(e.target.value)} />
          <button type="submit" className={btnPrimary} disabled={total >= 5 || !newName.trim()}>Add</button>
        </form>
      )}
    </Card>
  );
}
