import {
  CheckSquare,
  ChevronRight,
  Droplets,
  Flame,
  NotebookPen,
  Palette,
  Quote,
  ReceiptText,
  Save,
  Smile,
  Trophy,
} from 'lucide-react';
import { useDb } from '../db/hooks';
import {
  activeHabits,
  completionByDate,
  currentStreak,
  expensesFor,
  getSetting,
  isHabitDone,
  journalFor,
  moodFor,
  todosFor,
  waterMlFor,
} from '../db/selectors';
import { diffDays } from '../lib/date';
import { MOODS, SETTING_KEYS, type ChallengeSettings } from '../models/types';
import { stageForPercent } from '../models/haikus';
import { money } from './ui';
import { useTheme } from '../theme/ThemeProvider';
import type { FeatureKey } from './WellnessScoreCard';

interface TileProps {
  title: string;
  subtitle: string;
  metric: string;
  accent?: string;
  icon: typeof Droplets;
  onClick: () => void;
}

function FeatureTile({ title, subtitle, metric, accent, icon: Icon, onClick }: TileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col justify-between gap-4 bg-[var(--card)] p-5 text-left transition hover:-translate-y-0.5 active:scale-[0.98]"
      style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-card)' }}
    >
      <div className="flex w-full items-start justify-between gap-3">
        <span
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white shadow-sm transition group-hover:scale-105"
          style={{ background: accent ?? 'var(--accent)' }}
        >
          <Icon className="h-6 w-6" />
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)]">
          {metric}
          <ChevronRight className="h-3.5 w-3.5 text-[var(--muted)] transition group-hover:translate-x-0.5" />
        </span>
      </div>
      <div>
        <h3 className="font-serif text-lg font-semibold leading-snug text-[var(--text)]">{title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{subtitle}</p>
      </div>
    </button>
  );
}

export function FeaturesView({
  date,
  today,
  onOpenFeature,
  onOpenTheme,
  onOpenBackup,
}: {
  date: string;
  today: string;
  onOpenFeature: (f: FeatureKey) => void;
  onOpenTheme: () => void;
  onOpenBackup: () => void;
}) {
  const db = useDb();
  const { palette } = useTheme();

  // Live metrics for every feature tile
  const glassMl = Math.max(50, getSetting<number>(db, SETTING_KEYS.waterGlassMl, 250));
  const goalMl = Math.max(1, getSetting<number>(db, SETTING_KEYS.waterGoal, 8)) * glassMl;
  const ml = waterMlFor(db, date, glassMl);
  const waterPct = Math.min(100, Math.round((ml / goalMl) * 100));
  const haikuStage = stageForPercent(waterPct);

  const habits = activeHabits(db);
  const habitsDone = habits.filter((h) => isHabitDone(db, date, h.id)).length;
  const streak = currentStreak(completionByDate(db), habits.length, today);

  const todos = todosFor(db, date);
  const todosDone = todos.filter((t) => t.done).length;

  const moodId = moodFor(db, date);
  const moodMeta = MOODS.find((m) => m.id === moodId);

  const expenses = expensesFor(db, date);
  const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0);

  const journal = journalFor(db, date);
  const gratitudeFilled = (journal?.gratitude ?? []).filter((g) => g.trim()).length;
  const hasDump = Boolean(journal?.brainDump?.trim());

  const challenge = getSetting<ChallengeSettings>(db, SETTING_KEYS.challenge, {
    name: '30-Day Movement Challenge',
    startDate: today,
    totalDays: 30,
  });
  const dayNum = diffDays(challenge.startDate, today) + 1;
  const daysLeft = Math.max(0, challenge.totalDays - Math.max(0, dayNum));

  const quote = getSetting<string>(db, SETTING_KEYS.quote, 'Small steps, every single day.');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">
          All Individual Features
        </p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Explore every tool</h1>
        <p className="text-sm text-[var(--muted)]">
          Tap any module to open its dedicated full-screen tracker — all saved offline by date.
        </p>
      </div>

      {/* Primary Wellness Modules */}
      <section className="flex flex-col gap-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Daily Trackers</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FeatureTile
            title="Hydration & Haiku"
            subtitle={`Animated wave vessel · "${haikuStage.label}" verse`}
            metric={`${ml.toLocaleString()} ml · ${waterPct}%`}
            accent="#3f96b8"
            icon={Droplets}
            onClick={() => onOpenFeature('water')}
          />
          <FeatureTile
            title="Non-Negotiables"
            subtitle={`${habitsDone} of ${habits.length} checked · 28-day heatmap`}
            metric={`${streak}d streak`}
            accent="#c9724b"
            icon={Flame}
            onClick={() => onOpenFeature('habits')}
          />
          <FeatureTile
            title="To-Do & Templates"
            subtitle="Manual tasks + 4 one-tap healthy routines"
            metric={`${todosDone}/${todos.length} done`}
            accent="#6b8f71"
            icon={CheckSquare}
            onClick={() => onOpenFeature('todos')}
          />
          <FeatureTile
            title="Mood & Energy"
            subtitle={moodMeta ? moodMeta.hint : 'Daily emotional check-in'}
            metric={moodMeta ? `${moodMeta.emoji} ${moodMeta.label}` : 'Check in'}
            accent="#8a6fc8"
            icon={Smile}
            onClick={() => onOpenFeature('mood')}
          />
          <FeatureTile
            title="Expenses & Budget"
            subtitle="Category donut breakdown & daily cap"
            metric={money.format(expenseTotal)}
            accent="#d68b4c"
            icon={ReceiptText}
            onClick={() => onOpenFeature('expenses')}
          />
          <FeatureTile
            title="Gratitude & Brain Dump"
            subtitle={hasDump ? 'Brain dump active · auto-saved' : 'Sticky-note journaling'}
            metric={`${gratitudeFilled}/3 lines`}
            accent="#c47e93"
            icon={NotebookPen}
            onClick={() => onOpenFeature('journal')}
          />
        </div>
      </section>

      {/* Focus & Identity */}
      <section className="flex flex-col gap-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Focus & Identity</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FeatureTile
            title={challenge.name}
            subtitle={`Started ${challenge.startDate} · ${challenge.totalDays}-day goal`}
            metric={`${daysLeft}d left`}
            icon={Trophy}
            onClick={() => onOpenFeature('challenge')}
          />
          <FeatureTile
            title="Personal Mantra"
            subtitle={`“${quote.slice(0, 56)}${quote.length > 56 ? '…' : ''}”`}
            metric="Edit"
            icon={Quote}
            onClick={() => onOpenFeature('mantra')}
          />
        </div>
      </section>

      {/* App Preferences & Data */}
      <section className="flex flex-col gap-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">App & Data</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FeatureTile
            title="Theme Studio"
            subtitle={`${palette.name} palette · custom accent & card depth`}
            metric="Customize"
            icon={Palette}
            onClick={onOpenTheme}
          />
          <FeatureTile
            title="Backup & Restore"
            subtitle="Export or import full local JSON database"
            metric={`v${db.schemaVersion}`}
            icon={Save}
            onClick={onOpenBackup}
          />
        </div>
      </section>
    </div>
  );
}
