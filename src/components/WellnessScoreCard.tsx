import { CheckCircle2, Droplets, Flame, Smile } from 'lucide-react';
import { Card } from './ui';
import { ProgressRing } from './visuals';
import { useDb } from '../db/hooks';
import {
  activeHabits,
  getSetting,
  isHabitDone,
  moodFor,
  todosFor,
  waterMlFor,
} from '../db/selectors';
import { MOODS, SETTING_KEYS } from '../models/types';

export type FeatureKey =
  | 'water'
  | 'habits'
  | 'todos'
  | 'mood'
  | 'expenses'
  | 'journal'
  | 'challenge'
  | 'mantra';

export function WellnessScoreCard({
  className,
  date,
  onOpenFeature,
}: {
  className?: string;
  date: string;
  onOpenFeature: (f: FeatureKey) => void;
}) {
  const db = useDb();
  const habits = activeHabits(db);
  const habitsDone = habits.filter((h) => isHabitDone(db, date, h.id)).length;
  const habitsPct = habits.length ? habitsDone / habits.length : 0;

  const glassMl = Math.max(50, getSetting<number>(db, SETTING_KEYS.waterGlassMl, 250));
  const goalMl = Math.max(1, getSetting<number>(db, SETTING_KEYS.waterGoal, 8)) * glassMl;
  const ml = waterMlFor(db, date, glassMl);
  const waterPct = Math.min(1, ml / goalMl);

  const todos = todosFor(db, date);
  const todosDone = todos.filter((t) => t.done).length;
  const todosPct = todos.length ? todosDone / todos.length : 0;

  const mood = moodFor(db, date);
  const moodMeta = MOODS.find((m) => m.id === mood);
  const moodScore = mood ? 1 : 0;

  // Weighted daily wellness balance
  const score = Math.round(
    (habitsPct * 30 + waterPct * 30 + todosPct * 25 + moodScore * 15),
  );

  const pillars: {
    key: FeatureKey;
    label: string;
    value: string;
    pct: number;
    icon: typeof Flame;
  }[] = [
    { key: 'habits', label: 'Habits', value: `${habitsDone}/${habits.length}`, pct: Math.round(habitsPct * 100), icon: Flame },
    { key: 'water', label: 'Hydration', value: `${Math.round(waterPct * 100)}%`, pct: Math.round(waterPct * 100), icon: Droplets },
    { key: 'todos', label: 'Tasks', value: todos.length ? `${todosDone}/${todos.length}` : '0', pct: Math.round(todosPct * 100), icon: CheckCircle2 },
    { key: 'mood', label: 'Mood', value: moodMeta ? moodMeta.label : 'Unlogged', pct: mood ? 100 : 0, icon: Smile },
  ];

  const message =
    score >= 85
      ? 'Radiant rhythm today.'
      : score >= 55
        ? 'Steady, gentle momentum.'
        : score > 0
          ? 'Off to a soft start.'
          : 'Tap any pillar below to begin.';

  return (
    <Card className={className} title="Daily Balance" icon="✨" subtitle={message}>
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <ProgressRing value={score / 100} size={100} stroke={10}>
          <div className="text-center leading-none">
            <div className="font-serif text-3xl font-semibold tabular-nums">{score}</div>
            <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">score</div>
          </div>
        </ProgressRing>
        <div className="grid w-full grid-cols-2 gap-2">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => onOpenFeature(p.key)}
                className="flex items-center gap-2.5 rounded-2xl bg-[var(--bg)] p-2.5 text-left transition hover:bg-[var(--accent-soft)] active:scale-95"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[var(--card)] text-[var(--accent)] shadow-xs">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">{p.label}</div>
                  <div className="truncate text-sm font-semibold tabular-nums">{p.value}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
