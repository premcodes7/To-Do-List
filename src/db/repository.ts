// Write operations (data access layer). UI components call these; they never touch storage directly.

import { database, emptyTables, SCHEMA_VERSION, APP_ID } from './database';
import type { DbFile, ExpenseCategory, Tables } from '../models/types';
import { makeId } from '../lib/id';

const nowIso = () => new Date().toISOString();

// ---------- Settings (key/value) ----------

export function setSetting(key: string, value: unknown): void {
  database.write((t) => {
    const row = t.settings.find((s) => s.key === key);
    if (row) {
      row.value = value;
      row.updatedAt = nowIso();
    } else {
      t.settings.push({ key, value, updatedAt: nowIso() });
    }
  });
}

// ---------- Habits & streaks ----------

const MAX_HABITS = 5;
const MIN_HABITS = 3;

export function addHabit(name: string, emoji: string): void {
  const clean = name.trim();
  if (!clean) return;
  database.write((t) => {
    const active = t.habits.filter((h) => !h.archived).length;
    if (active >= MAX_HABITS) return;
    t.habits.push({ id: makeId(), name: clean, emoji: emoji || '✨', createdAt: nowIso(), archived: false });
  });
}

/** Soft-delete: habit is hidden going forward but historical logs stay intact. */
export function archiveHabit(habitId: string): void {
  database.write((t) => {
    const active = t.habits.filter((h) => !h.archived).length;
    if (active <= MIN_HABITS) return;
    const h = t.habits.find((x) => x.id === habitId);
    if (h) h.archived = true;
  });
}

export function toggleHabit(date: string, habitId: string): void {
  const id = `${date}:${habitId}`;
  database.write((t) => {
    const log = t.habit_logs.find((l) => l.id === id);
    if (log) {
      log.done = !log.done;
      log.updatedAt = nowIso();
    } else {
      t.habit_logs.push({ id, date, habitId, done: true, updatedAt: nowIso() });
    }
  });
}

// ---------- To-do list & templates ----------

export function addTodo(date: string, title: string): void {
  const clean = title.trim();
  if (!clean) return;
  database.write((t) => {
    const ts = nowIso();
    t.todos.push({ id: makeId(), date, title: clean, done: false, createdAt: ts, updatedAt: ts });
  });
}

export function toggleTodo(id: string): void {
  database.write((t) => {
    const row = t.todos.find((x) => x.id === id);
    if (row) {
      row.done = !row.done;
      row.updatedAt = nowIso();
    }
  });
}

export function updateTodoTitle(id: string, title: string): void {
  const clean = title.trim();
  if (!clean) return;
  database.write((t) => {
    const row = t.todos.find((x) => x.id === id);
    if (row) {
      row.title = clean;
      row.updatedAt = nowIso();
    }
  });
}

export function deleteTodo(id: string): void {
  database.write((t) => {
    t.todos = t.todos.filter((x) => x.id !== id);
  });
}

/** Adds template tasks to a day, skipping any title that already exists that day. */
export function applyTemplate(date: string, tasks: string[]): number {
  let added = 0;
  database.write((t) => {
    const existing = new Set(t.todos.filter((x) => x.date === date).map((x) => x.title.toLowerCase()));
    for (const title of tasks) {
      if (existing.has(title.toLowerCase())) continue;
      const ts = nowIso();
      t.todos.push({ id: makeId(), date, title, done: false, createdAt: ts, updatedAt: ts });
      existing.add(title.toLowerCase());
      added++;
    }
  });
  return added;
}

/** Daily rollover: copy unfinished tasks from one day to another. Source day is left untouched. */
export function carryOverTodos(from: string, to: string): number {
  let count = 0;
  database.write((t) => {
    const existing = new Set(t.todos.filter((x) => x.date === to).map((x) => x.title.toLowerCase()));
    const candidates = t.todos.filter((x) => x.date === from && !x.done);
    for (const item of candidates) {
      const key = item.title.toLowerCase();
      if (existing.has(key)) continue;
      const ts = nowIso();
      t.todos.push({ id: makeId(), date: to, title: item.title, done: false, createdAt: ts, updatedAt: ts });
      existing.add(key);
      count++;
    }
  });
  return count;
}

// ---------- Water ----------

function currentTimeHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function setWater(date: string, glasses: number, glassMl = 250): void {
  const value = Math.max(0, Math.min(40, Math.round(glasses)));
  const ml = Math.max(0, value * glassMl);
  database.write((t) => {
    const row = t.water_logs.find((w) => w.date === date);
    if (row) {
      row.glasses = value;
      row.ml = ml;
      row.drinks = Array.isArray(row.drinks) ? row.drinks : [];
      row.updatedAt = nowIso();
    } else {
      t.water_logs.push({ id: date, date, glasses: value, ml, drinks: [], updatedAt: nowIso() });
    }
  });
}

export function addWaterDrink(date: string, addMl: number, label: string, glassMl = 250): void {
  const safeMl = Math.max(10, Math.min(3000, Math.round(addMl)));
  database.write((t) => {
    let row = t.water_logs.find((w) => w.date === date);
    if (!row) {
      row = { id: date, date, glasses: 0, ml: 0, drinks: [], updatedAt: nowIso() };
      t.water_logs.push(row);
    }
    const baseMl = typeof row.ml === 'number' ? row.ml : row.glasses * glassMl;
    const nextMl = Math.min(12000, baseMl + safeMl);
    row.ml = nextMl;
    row.glasses = Math.round(nextMl / Math.max(50, glassMl));
    row.drinks = [
      ...(Array.isArray(row.drinks) ? row.drinks : []),
      { id: makeId(), time: currentTimeHHMM(), ml: safeMl, label },
    ];
    row.updatedAt = nowIso();
  });
}

export function removeWaterDrink(date: string, drinkId: string, glassMl = 250): void {
  database.write((t) => {
    const row = t.water_logs.find((w) => w.date === date);
    if (!row || !Array.isArray(row.drinks)) return;
    const target = row.drinks.find((d) => d.id === drinkId);
    if (!target) return;
    row.drinks = row.drinks.filter((d) => d.id !== drinkId);
    const nextMl = Math.max(0, (typeof row.ml === 'number' ? row.ml : row.glasses * glassMl) - target.ml);
    row.ml = nextMl;
    row.glasses = Math.round(nextMl / Math.max(50, glassMl));
    row.updatedAt = nowIso();
  });
}

export function setWaterMl(date: string, totalMl: number, glassMl = 250): void {
  const nextMl = Math.max(0, Math.min(12000, Math.round(totalMl)));
  database.write((t) => {
    const row = t.water_logs.find((w) => w.date === date);
    if (row) {
      row.ml = nextMl;
      row.glasses = Math.round(nextMl / Math.max(50, glassMl));
      row.drinks = Array.isArray(row.drinks) ? row.drinks : [];
      row.updatedAt = nowIso();
    } else {
      t.water_logs.push({
        id: date,
        date,
        glasses: Math.round(nextMl / Math.max(50, glassMl)),
        ml: nextMl,
        drinks: [],
        updatedAt: nowIso(),
      });
    }
  });
}

// ---------- Mood ----------

export function setMood(date: string, mood: Tables['mood_checkins'][number]['mood']): void {
  database.write((t) => {
    const row = t.mood_checkins.find((m) => m.date === date);
    if (row) {
      row.mood = mood;
      row.updatedAt = nowIso();
    } else {
      t.mood_checkins.push({ id: date, date, mood, updatedAt: nowIso() });
    }
  });
}

// ---------- Expenses ----------

export function addExpense(input: { date: string; title: string; amount: number; category: ExpenseCategory }): void {
  const title = input.title.trim();
  if (!title || !(input.amount > 0)) return;
  database.write((t) => {
    t.expenses.push({
      id: makeId(),
      date: input.date,
      title,
      amount: Math.round(input.amount * 100) / 100,
      category: input.category,
      createdAt: nowIso(),
    });
  });
}

export function deleteExpense(id: string): void {
  database.write((t) => {
    t.expenses = t.expenses.filter((e) => e.id !== id);
  });
}

// ---------- Gratitude & brain dump ----------

export function saveJournal(date: string, patch: { gratitude?: string[]; brainDump?: string }): void {
  database.write((t) => {
    let row = t.journal_entries.find((j) => j.date === date);
    if (!row) {
      row = { id: date, date, gratitude: ['', '', ''], brainDump: '', updatedAt: nowIso() };
      t.journal_entries.push(row);
    }
    if (patch.gratitude) row.gratitude = patch.gratitude.slice(0, 3);
    if (patch.brainDump !== undefined) row.brainDump = patch.brainDump;
    row.updatedAt = nowIso();
  });
}

// ---------- Backup / restore ----------

export function exportBackupJson(db: DbFile): string {
  return JSON.stringify({ ...db, exportedAt: nowIso() }, null, 2);
}

export type ImportResult = { ok: true; counts: Record<string, number> } | { ok: false; error: string };

export function importBackupJson(text: string): ImportResult {
  let parsed: Partial<DbFile>;
  try {
    parsed = JSON.parse(text) as Partial<DbFile>;
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
  if (!parsed || parsed.app !== APP_ID || !parsed.tables || typeof parsed.tables !== 'object') {
    return { ok: false, error: 'This file is not a Day Dream backup.' };
  }
  if ((parsed.schemaVersion ?? 0) > SCHEMA_VERSION) {
    return { ok: false, error: 'This backup was made by a newer version of the app.' };
  }

  const tables = emptyTables();
  for (const key of Object.keys(tables) as (keyof Tables)[]) {
    const rows = parsed.tables[key];
    if (Array.isArray(rows)) tables[key] = rows as never;
  }

  database.replace({ app: APP_ID, schemaVersion: parsed.schemaVersion ?? 0, tables });

  const counts = Object.fromEntries(
    Object.entries(tables).map(([k, v]) => [k, (v as unknown[]).length]),
  );
  return { ok: true, counts };
}

export function eraseAllData(): void {
  database.replace({ app: APP_ID, schemaVersion: 0, tables: emptyTables() });
}
