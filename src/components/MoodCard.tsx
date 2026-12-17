import { Card } from './ui';
import { useDb } from '../db/hooks';
import { moodFor } from '../db/selectors';
import { setMood } from '../db/repository';
import { MOODS } from '../models/types';
import { cn } from '../utils/cn';

export function MoodCard({ className, date }: { className?: string; date: string }) {
  const db = useDb();
  const mood = moodFor(db, date);
  const current = MOODS.find((m) => m.id === mood);

  return (
    <Card className={className} title="Mood & energy" icon="🌤️" subtitle="Daily check-in">
      <div className="grid grid-cols-5 gap-2">
        {MOODS.map((m) => {
          const active = m.id === mood;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={active}
              onClick={() => setMood(date, m.id)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-2xl border px-1 py-3 text-center transition active:scale-95',
                active
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm'
                  : 'border-transparent bg-[var(--bg)] hover:border-[var(--border)]',
              )}
            >
              <span className={cn('text-2xl transition-transform', active && 'scale-110')} aria-hidden>
                {m.emoji}
              </span>
              <span className="text-[11px] font-medium leading-tight">{m.label}</span>
            </button>
          );
        })}
      </div>
      <p className="text-sm text-[var(--muted)]">
        {current
          ? `Checked in: ${current.label} — ${current.hint}. Tap another to change it.`
          : 'How are you feeling today? Tap one to check in.'}
      </p>
    </Card>
  );
}
