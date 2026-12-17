import { useEffect, useRef, useState } from 'react';
import { Card, inputClass } from './ui';
import { useDb } from '../db/hooks';
import { journalFor } from '../db/selectors';
import { saveJournal } from '../db/repository';
import { cn } from '../utils/cn';

const PROMPTS = ['Something that made me smile…', 'A person I appreciate…', 'A small win I enjoyed…'];
type Tab = 'gratitude' | 'brain';
interface Draft {
  gratitude: string[];
  brainDump: string;
}

/**
 * Sticky-note card. Parent should pass key={date} so drafts reset per day.
 * Autosaves to the local database 450ms after the last keystroke, and flushes on unmount.
 */
export function GratitudeCard({ className, date }: { className?: string; date: string }) {
  const db = useDb();
  const saved = journalFor(db, date);
  const [tab, setTab] = useState<Tab>('gratitude');
  const [draft, setDraft] = useState<Draft>(() => ({
    gratitude: [0, 1, 2].map((i) => saved?.gratitude?.[i] ?? ''),
    brainDump: saved?.brainDump ?? '',
  }));
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const timer = useRef<number | null>(null);
  const latest = useRef<Draft>(draft);

  const flush = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
      saveJournal(date, latest.current);
    }
  };

  useEffect(() => {
    return () => flush();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const update = (next: Draft) => {
    latest.current = next;
    setDraft(next);
    setStatus('saving');
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      saveJournal(date, latest.current);
      setStatus('saved');
    }, 450);
  };

  return (
    <Card
      className={cn('-rotate-[0.4deg] bg-[var(--accent-soft)]', className)}
      title="Gratitude & brain dump"
      icon="📌"
      subtitle="Notes to self, saved automatically"
    >
      <div className="flex gap-1 rounded-full bg-[var(--card)]/70 p-1" role="tablist">
        {(['gratitude', 'brain'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              'flex-1 rounded-full px-3 py-1.5 text-sm font-medium transition',
              tab === t ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-sm' : 'text-[var(--muted)] hover:text-[var(--text)]',
            )}
          >
            {t === 'gratitude' ? '3 good things' : 'Brain dump'}
          </button>
        ))}
      </div>

      {tab === 'gratitude' ? (
        <div className="flex flex-col gap-3">
          {draft.gratitude.map((g, i) => (
            <label key={i} className="flex items-center gap-3">
              <span className="font-serif text-xl text-[var(--muted)]">{i + 1}.</span>
              <input
                className="w-full min-w-0 border-b-2 border-dashed border-[var(--border)] bg-transparent py-2 font-serif text-base text-[var(--text)] placeholder:italic placeholder:text-[var(--muted)] outline-none focus:border-[var(--accent)]"
                placeholder={PROMPTS[i]}
                value={g}
                maxLength={140}
                onChange={(e) => {
                  const arr = [...draft.gratitude];
                  arr[i] = e.target.value;
                  update({ ...draft, gratitude: arr });
                }}
              />
            </label>
          ))}
        </div>
      ) : (
        <textarea
          className={cn(inputClass, 'min-h-[13rem] resize-y font-serif leading-[1.75rem]')}
          style={{
            backgroundImage: 'repeating-linear-gradient(transparent 0 1.6rem, var(--border) 1.6rem 1.75rem)',
            backgroundAttachment: 'local',
          }}
          placeholder="Dump everything on your mind here. No structure needed…"
          value={draft.brainDump}
          onChange={(e) => update({ ...draft, brainDump: e.target.value })}
        />
      )}

      <p className="text-right text-[11px] text-[var(--muted)]" aria-live="polite">
        {status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved on this device ✓' : 'Stored on this device'}
      </p>
    </Card>
  );
}
