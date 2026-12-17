// Domain models for the Day Dream wellness dashboard.
// Every daily record is keyed by a local date string: YYYY-MM-DD.

export const MOODS = [
  { id: 'glowing', label: 'Glowing', emoji: '✨', hint: 'Radiant and warm' },
  { id: 'calm', label: 'Calm', emoji: '🍃', hint: 'Peaceful and steady' },
  { id: 'tired', label: 'Tired', emoji: '😴', hint: 'Running on low battery' },
  { id: 'stressed', label: 'Stressed', emoji: '🌀', hint: 'A lot on my plate' },
  { id: 'energized', label: 'Energized', emoji: '⚡', hint: 'Ready to take on the day' },
] as const;
export type MoodId = (typeof MOODS)[number]['id'];

export const EXPENSE_CATEGORIES = [
  { id: 'Food', emoji: '🍜', color: '#e9a25b' },
  { id: 'Travel', emoji: '🚆', color: '#7aa6c2' },
  { id: 'Shopping', emoji: '🛍️', color: '#c48bb8' },
  { id: 'Bills', emoji: '🧾', color: '#8aa17a' },
  { id: 'Other', emoji: '📦', color: '#a9a29a' },
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]['id'];

export type PaletteId = 'matcha' | 'blush' | 'terracotta' | 'lavender' | 'minimal';
export type RadiusStyle = 'sharp' | 'soft' | 'round';
export type ShadowStyle = 'flat' | 'soft' | 'lifted';

export interface ThemeSettings {
  paletteId: PaletteId;
  accent: string | null; // hex, null = palette default
  radius: RadiusStyle;
  shadow: ShadowStyle;
}

export interface ChallengeSettings {
  name: string;
  startDate: string; // YYYY-MM-DD
  totalDays: number;
}

export const SETTING_KEYS = {
  profileName: 'profileName',
  quote: 'quote',
  challenge: 'challenge',
  theme: 'theme',
  waterGoal: 'waterGoal',
  waterGlassMl: 'waterGlassMl',
  waterUnit: 'waterUnit', // 'glasses' | 'ml'
  waterAquaTint: 'waterAquaTint', // boolean
  dailyBudget: 'dailyBudget',
} as const;

export type WaterUnit = 'glasses' | 'ml';

export interface DrinkEntry {
  id: string;
  time: string; // HH:mm
  ml: number;
  label: string;
}

export const APP_NAME = 'Day Dream';

// ---- Table rows (mirror the SQLite-style schema in db/database.ts) ----

export interface SettingRow {
  key: string;
  value: unknown;
  updatedAt: string;
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  createdAt: string;
  archived: boolean;
}

export interface HabitLog {
  id: string; // `${date}:${habitId}`
  date: string;
  habitId: string;
  done: boolean;
  updatedAt: string;
}

export interface Todo {
  id: string;
  date: string;
  title: string;
  done: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  date: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  createdAt: string;
}

export interface WaterLog {
  id: string; // = date
  date: string;
  glasses: number;
  ml: number;
  drinks: DrinkEntry[];
  updatedAt: string;
}

export interface MoodCheckin {
  id: string; // = date
  date: string;
  mood: MoodId;
  updatedAt: string;
}

export interface JournalEntry {
  id: string; // = date
  date: string;
  gratitude: string[]; // always 3 items
  brainDump: string;
  updatedAt: string;
}

export interface Tables {
  settings: SettingRow[];
  habits: Habit[];
  habit_logs: HabitLog[];
  todos: Todo[];
  expenses: Expense[];
  water_logs: WaterLog[];
  mood_checkins: MoodCheckin[];
  journal_entries: JournalEntry[];
}

export interface DbFile {
  app: string;
  schemaVersion: number;
  tables: Tables;
  exportedAt?: string;
}
