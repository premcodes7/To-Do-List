import { useState } from 'react';
import { Card, btnGhost, btnPrimary, inputClass } from './ui';
import { useDb } from '../db/hooks';
import { getSetting } from '../db/selectors';
import { setSetting } from '../db/repository';
import { SETTING_KEYS, type ChallengeSettings } from '../models/types';
import { diffDays, formatLongDate, formatWeekday, greetingFor } from '../lib/date';
import { cn } from '../utils/cn';

const DEFAULT_QUOTE = 'Small steps, every single day.';

// ---------- Greeting, live date & day navigation ----------

interface GreetingProps {
  className?: string;
  now: Date;
  today: string;
  viewDate: string;
  onNavigate: (days: number) => void;
  onToday: () => void;
}

export function GreetingCard({ className, now, today, viewDate, onNavigate, onToday }: GreetingProps) {
  const db = useDb();
  const name = getSetting<string>(db, SETTING_KEYS.profileName, '');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const isToday = viewDate === today;

  return (
    <Card className={cn('relative overflow-hidden', className)}>
      <div className="flex flex-col gap-1">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
          {formatWeekday(today)} · {formatLongDate(today)} · {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
        <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
          {greetingFor(now.getHours())}
          {name ? `, ${name}` : ''} <span aria-hidden>🌿</span>
        </h1>

        {editing ? (
          <form
            className="flex max-w-sm gap-2 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              setSetting(SETTING_KEYS.profileName, draft.trim());
              setEditing(false);
            }}
          >
            <input
              autoFocus
              className={inputClass}
              placeholder="Your first name"
              value={draft}
              maxLength={24}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button type="submit" className={btnPrimary}>Save</button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraft(name);
              setEditing(true);
            }}
            className="self-start pt-1 text-sm text-[var(--muted)] transition hover:text-[var(--text)]"
          >
            {name ? 'Edit name ✎' : 'Add your name ✎'}
          </button>
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
        <button type="button" className={btnGhost} onClick={() => onNavigate(-1)} aria-label="Previous day">
          ‹ Prev
        </button>
        <span className="rounded-full bg-[var(--accent-soft)] px-4 py-1.5 text-sm font-medium">
          {isToday ? 'Today' : `Viewing ${formatWeekday(viewDate)}, ${formatLongDate(viewDate)}`}
        </span>
        <button
          type="button"
          className={btnGhost}
          onClick={() => onNavigate(1)}
          disabled={isToday}
          aria-label="Next day"
        >
          Next ›
        </button>
        {!isToday && (
          <button type="button" className={btnPrimary} onClick={onToday}>
            Back to today
          </button>
        )}
      </div>
    </Card>
  );
}

// ---------- Live challenge countdown ----------

export function ChallengeCard({ className, today }: { className?: string; today: string }) {
  const db = useDb();
  const challenge = getSetting<ChallengeSettings>(db, SETTING_KEYS.challenge, {
    name: '30-Day Movement Challenge',
    startDate: today,
    totalDays: 30,
  });
  const total = Math.max(1, challenge.totalDays);
  const dayNumber = diffDays(challenge.startDate, today) + 1;

  let status: string;
  let percent: number;
  let remaining: number;
  if (dayNumber < 1) {
    const wait = 1 - dayNumber;
    status = `Starts in ${wait} day${wait === 1 ? '' : 's'}`;
    percent = 0;
    remaining = total;
  } else if (dayNumber > total) {
    status = 'Challenge complete 🎉';
    percent = 100;
    remaining = 0;
  } else {
    status = `Day ${dayNumber} of ${total}`;
    percent = (dayNumber / total) * 100;
    remaining = total - dayNumber;
  }

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ChallengeSettings>(challenge);

  const save = () => {
    setSetting(SETTING_KEYS.challenge, {
      name: form.name.trim() || challenge.name,
      startDate: form.startDate || today,
      totalDays: Math.min(365, Math.max(1, Math.round(Number(form.totalDays) || 30))),
    });
    setEditing(false);
  };

  return (
    <Card
      className={className}
      title={challenge.name}
      icon="🏁"
      subtitle={status}
      right={
        <button
          type="button"
          className={btnGhost}
          onClick={() => {
            setForm(challenge);
            setEditing((e) => !e);
          }}
        >
          {editing ? 'Close' : 'Edit'}
        </button>
      }
    >
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="font-serif text-5xl font-semibold leading-none">{remaining}</div>
          <div className="mt-1 text-xs uppercase tracking-wider text-[var(--muted)]">days remaining</div>
        </div>
        <div className="text-right text-xs text-[var(--muted)]">
          <div>{total} day challenge</div>
          <div>Started {challenge.startDate}</div>
        </div>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--accent-soft)]" role="progressbar" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-700" style={{ width: `${percent}%` }} />
      </div>

      {editing && (
        <form
          className="grid grid-cols-1 gap-2 rounded-2xl bg-[var(--bg)] p-3 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input className={inputClass} placeholder="Challenge name" value={form.name} maxLength={40} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className={inputClass} type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          <div className="flex gap-2">
            <input className={inputClass} type="number" min={1} max={365} value={form.totalDays} onChange={(e) => setForm({ ...form, totalDays: Number(e.target.value) })} />
            <button type="submit" className={btnPrimary}>Save</button>
          </div>
        </form>
      )}
    </Card>
  );
}

// ---------- Editable quote / mantra ----------

export function QuoteCard({ className }: { className?: string }) {
  const db = useDb();
  const quote = getSetting<string>(db, SETTING_KEYS.quote, DEFAULT_QUOTE);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(quote);

  return (
    <Card
      className={cn('bg-[var(--accent-soft)]', className)}
      title="Mantra"
      icon="🕊️"
      right={
        <button
          type="button"
          className={btnGhost}
          onClick={() => {
            setDraft(quote);
            setEditing((e) => !e);
          }}
        >
          {editing ? 'Close' : 'Edit'}
        </button>
      }
    >
      {editing ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setSetting(SETTING_KEYS.quote, draft.trim() || DEFAULT_QUOTE);
            setEditing(false);
          }}
        >
          <textarea className={inputClass} rows={3} maxLength={160} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button type="submit" className={btnPrimary}>Save mantra</button>
        </form>
      ) : (
        <blockquote className="font-serif text-xl italic leading-snug text-[var(--text)]">“{quote}”</blockquote>
      )}
    </Card>
  );
}
