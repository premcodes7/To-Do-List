// Local database service.
// Mirrors a relational SQLite schema (tables, primary keys, versioned migrations)
// and persists the whole store to on-device storage after every write.
// No network access is used anywhere in this module.

import type { DbFile, Habit, Tables } from '../models/types';
import { makeId } from '../lib/id';

export const APP_ID = 'daily-wellness';
export const SCHEMA_VERSION = 3;
const STORAGE_KEY = 'daily-wellness.db';

export function emptyTables(): Tables {
  return {
    settings: [],
    habits: [],
    habit_logs: [],
    todos: [],
    expenses: [],
    water_logs: [],
    mood_checkins: [],
    journal_entries: [],
  };
}

interface Migration {
  version: number;
  description: string;
  // Logical DDL the store mirrors (documentation of the schema).
  schema: string[];
  up: (tables: Tables) => void;
}

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    description: 'Initial schema and starter non-negotiables',
    schema: [
      'settings(key TEXT PK, value JSON, updatedAt TEXT)',
      'habits(id TEXT PK, name TEXT, emoji TEXT, createdAt TEXT)',
      'habit_logs(id TEXT PK = date:habitId, date TEXT, habitId TEXT, done INT, updatedAt TEXT)',
      'todos(id TEXT PK, date TEXT, title TEXT, done INT, createdAt TEXT, updatedAt TEXT)',
      'expenses(id TEXT PK, date TEXT, title TEXT, amount REAL, category TEXT, createdAt TEXT)',
      'water_logs(id TEXT PK = date, date TEXT, glasses INT, updatedAt TEXT)',
      'mood_checkins(id TEXT PK = date, date TEXT, mood TEXT, updatedAt TEXT)',
      'journal_entries(id TEXT PK = date, date TEXT, gratitude JSON, brainDump TEXT, updatedAt TEXT)',
    ],
    up: (t) => {
      if (t.habits.length === 0) {
        const createdAt = new Date().toISOString();
        const starter: Omit<Habit, 'archived'>[] = [
          { id: makeId(), name: 'Move for 20 minutes', emoji: '🏃', createdAt },
          { id: makeId(), name: 'Read 10 pages', emoji: '📖', createdAt },
          { id: makeId(), name: 'Lights out by 11', emoji: '🌙', createdAt },
          { id: makeId(), name: 'Eat a vegetable', emoji: '🥗', createdAt },
        ];
        t.habits.push(...starter.map((h) => ({ ...h, archived: false })));
      }
    },
  },
  {
    version: 2,
    description: 'Add archived flag to habits (soft delete keeps history intact)',
    schema: ['habits.archived INT DEFAULT 0'],
    up: (t) => {
      t.habits = t.habits.map((h) => ({ ...h, archived: Boolean(h.archived) }));
    },
  },
  {
    version: 3,
    description: 'Add ml precision and timestamped drink log entries to water_logs',
    schema: ['water_logs.ml INT DEFAULT 0', 'water_logs.drinks JSON DEFAULT []'],
    up: (t) => {
      const glassMlSetting = t.settings.find((s) => s.key === 'waterGlassMl');
      const defaultGlassMl = typeof glassMlSetting?.value === 'number' && glassMlSetting.value > 0 ? glassMlSetting.value : 250;
      t.water_logs = t.water_logs.map((w) => ({
        ...w,
        ml: typeof w.ml === 'number' ? w.ml : Math.max(0, (w.glasses ?? 0) * defaultGlassMl),
        drinks: Array.isArray(w.drinks) ? w.drinks : [],
      }));
    },
  },
];

/** Runs every pending migration in order and returns the upgraded file. */
export function migrate(db: DbFile): DbFile {
  const next: DbFile = { ...db, app: APP_ID, tables: { ...emptyTables(), ...db.tables } };
  for (const m of MIGRATIONS) {
    if (m.version > next.schemaVersion) {
      m.up(next.tables);
      next.schemaVersion = m.version;
    }
  }
  return next;
}

function persist(db: DbFile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.warn('Could not persist local data', err);
  }
}

function load(): DbFile {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    raw = null;
  }

  let base: DbFile = { app: APP_ID, schemaVersion: 0, tables: emptyTables() };
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<DbFile>;
      base = {
        app: APP_ID,
        schemaVersion: typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 0,
        tables: { ...emptyTables(), ...parsed.tables },
      };
    } catch {
      // Keep the unreadable payload aside so nothing is silently lost.
      try {
        localStorage.setItem(`${STORAGE_KEY}.corrupt-${Date.now()}`, raw);
      } catch {
        /* ignore quota errors */
      }
      console.warn('Local store was corrupt; starting a fresh store.');
    }
  }

  const migrated = migrate(base);
  if (!raw || migrated.schemaVersion !== base.schemaVersion) persist(migrated);
  return migrated;
}

let state: DbFile = load();
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((l) => l());
}

/**
 * Single access point to the store.
 * - write(): transactional-style mutation (clone -> mutate -> persist -> notify)
 * - getSnapshot/subscribe: used by React via useSyncExternalStore
 */
export const database = {
  getSnapshot(): DbFile {
    return state;
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  write(mutator: (tables: Tables) => void): void {
    const next: DbFile = structuredClone(state);
    mutator(next.tables);
    state = next;
    persist(state);
    emit();
  },
  replace(next: DbFile): void {
    state = migrate(next);
    persist(state);
    emit();
  },
};
