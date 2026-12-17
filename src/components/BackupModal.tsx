import { useRef, useState } from 'react';
import { btnGhost, btnPrimary } from './ui';
import { useDb } from '../db/hooks';
import { eraseAllData, exportBackupJson, importBackupJson } from '../db/repository';
import { todayKey } from '../lib/date';

export function BackupModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const db = useDb();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  if (!open) return null;

  const t = db.tables;
  const counts: [string, number][] = [
    ['Habits', t.habits.filter((h) => !h.archived).length],
    ['Habit check-offs', t.habit_logs.filter((l) => l.done).length],
    ['Tasks', t.todos.length],
    ['Expenses', t.expenses.length],
    ['Water days', t.water_logs.length],
    ['Mood check-ins', t.mood_checkins.length],
    ['Journal entries', t.journal_entries.length],
  ];

  const exportFile = () => {
    const blob = new Blob([exportBackupJson(db)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `day-dream-backup-${todayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage({ tone: 'ok', text: 'Backup downloaded. Keep it somewhere safe.' });
  };

  const importFile = async (file: File) => {
    const text = await file.text();
    if (!window.confirm('Importing replaces everything on this device with the backup. Continue?')) return;
    const result = importBackupJson(text);
    setMessage(
      result.ok
        ? { tone: 'ok', text: `Restored ${Object.values(result.counts).reduce((a, b) => a + b, 0)} records.` }
        : { tone: 'error', text: result.error },
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Backup and restore"
        className="relative flex max-h-[90vh] w-full max-w-md flex-col gap-5 overflow-y-auto bg-[var(--card)] p-6 text-[var(--text)] shadow-2xl"
        style={{ borderRadius: 'var(--radius-card)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold">Backup & restore</h2>
            <p className="text-xs text-[var(--muted)]">Everything lives on this device. Export a JSON copy anytime.</p>
          </div>
          <button type="button" className={btnGhost} onClick={onClose}>Close</button>
        </div>

        <ul className="grid grid-cols-2 gap-2 text-sm">
          {counts.map(([label, n]) => (
            <li key={label} className="flex items-center justify-between rounded-2xl bg-[var(--bg)] px-3 py-2">
              <span className="text-[var(--muted)]">{label}</span>
              <span className="font-semibold tabular-nums">{n}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-2">
          <button type="button" className={btnPrimary} onClick={exportFile}>Export JSON backup</button>
          <button type="button" className={btnGhost} onClick={() => fileRef.current?.click()}>Import backup file…</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importFile(f);
              e.target.value = '';
            }}
          />
        </div>

        <div className="flex flex-col gap-2 rounded-2xl border border-[#e8b4a8] bg-[#fdf1ee] p-4 text-[#7a3426]">
          <p className="text-sm font-semibold">Danger zone</p>
          <p className="text-xs opacity-80">Erases every habit, task, expense, and note stored on this device.</p>
          <button
            type="button"
            className="self-start rounded-full border border-[#c2553f] px-3.5 py-1.5 text-sm font-medium text-[#a0412d] transition hover:bg-[#c2553f] hover:text-white"
            onClick={() => {
              if (!window.confirm('Erase ALL data on this device? This cannot be undone.')) return;
              eraseAllData();
              setMessage({ tone: 'ok', text: 'All data erased. Starter habits restored.' });
            }}
          >
            Erase all data
          </button>
        </div>

        {message && (
          <p className={message.tone === 'ok' ? 'text-sm text-[var(--accent)]' : 'text-sm text-[#c2553f]'} role="status">
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}
