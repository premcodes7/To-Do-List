// Read-only queries over the in-memory snapshot of the database.

import type { DbFile, Expense, Habit, JournalEntry, MoodId, Todo } from '../models/types';
import { shiftKey } from '../lib/date';

export function getSetting<T>(db: DbFile, key: string, fallback: T): T {
  const row = db.tables.settings.find((s) => s.key === key);
  return row ? (row.value as T) : fallback;
}

export const activeHabits = (db: DbFile): Habit[] => db.tables.habits.filter((h) => !h.archived);

export const habitLogId = (date: string, habitId: string) => `${date}:${habitId}`;

export function isHabitDone(db: DbFile, date: string, habitId: string): boolean {
  const id = habitLogId(date, habitId);
  return db.tables.habit_logs.some((l) => l.id === id && l.done);
}

/** Map of date -> number of active habits completed that day. Built once per render. */
export function completionByDate(db: DbFile): Map<string, number> {
  const active = new Set(activeHabits(db).map((h) => h.id));
  const map = new Map<string, number>();
  for (const l of db.tables.habit_logs) {
    if (l.done && active.has(l.habitId)) map.set(l.date, (map.get(l.date) ?? 0) + 1);
  }
  return map;
}

/** Consecutive days (ending today, or yesterday if today is not finished yet) with all habits done. */
export function currentStreak(completion: Map<string, number>, total: number, today: string): number {
  if (total === 0) return 0;
  const complete = (d: string) => (completion.get(d) ?? 0) >= total;
  let cursor = complete(today) ? today : shiftKey(today, -1);
  let streak = 0;
  while (complete(cursor) && streak < 3650) {
    streak++;
    cursor = shiftKey(cursor, -1);
  }
  return streak;
}

const byCreated = <T extends { createdAt: string }>(a: T, b: T) => a.createdAt.localeCompare(b.createdAt);

export const todosFor = (db: DbFile, date: string): Todo[] =>
  db.tables.todos.filter((t) => t.date === date).sort(byCreated);

export const expensesFor = (db: DbFile, date: string): Expense[] =>
  db.tables.expenses.filter((e) => e.date === date).sort(byCreated);

export const waterFor = (db: DbFile, date: string): number =>
  db.tables.water_logs.find((w) => w.date === date)?.glasses ?? 0;

export const waterLogFor = (db: DbFile, date: string) =>
  db.tables.water_logs.find((w) => w.date === date);

export function waterMlFor(db: DbFile, date: string, glassMl = 250): number {
  const row = db.tables.water_logs.find((w) => w.date === date);
  if (!row) return 0;
  return typeof row.ml === 'number' ? row.ml : row.glasses * glassMl;
}

export const moodFor = (db: DbFile, date: string): MoodId | null =>
  db.tables.mood_checkins.find((m) => m.date === date)?.mood ?? null;

export const journalFor = (db: DbFile, date: string): JournalEntry | undefined =>
  db.tables.journal_entries.find((j) => j.date === date);
