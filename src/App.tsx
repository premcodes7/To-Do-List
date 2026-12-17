import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Droplets,
  HardDriveDownload,
  Layers,
  LayoutGrid,
  Palette,
} from 'lucide-react';
import { ThemeProvider } from './theme/ThemeProvider';
import { useToday } from './hooks/useToday';
import { useDb } from './db/hooks';
import { btnGhost, btnPrimary } from './components/ui';
import { GreetingCard, ChallengeCard, QuoteCard } from './components/HeaderCards';
import { MoodCard } from './components/MoodCard';
import { HabitsCard } from './components/HabitsCard';
import { TodoCard } from './components/TodoCard';
import { WaterCard } from './components/WaterCard';
import { ExpenseCard } from './components/ExpenseCard';
import { GratitudeCard } from './components/GratitudeCard';
import { WellnessScoreCard, type FeatureKey } from './components/WellnessScoreCard';
import { FeaturesView } from './components/FeaturesView';
import { ThemeDrawer } from './components/ThemeDrawer';
import { BackupModal } from './components/BackupModal';
import { formatLongDate, shiftKey } from './lib/date';
import { APP_NAME } from './models/types';
import { LOGO_SRC } from './brand/logo';
import { cn } from './utils/cn';

type NavTab = 'dashboard' | 'features' | 'hydrate';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'features', label: 'Features', icon: Layers },
  { id: 'hydrate', label: 'Hydrate', icon: Droplets },
];

const FEATURE_TITLES: Record<FeatureKey, string> = {
  water: 'Hydration & Haiku',
  habits: 'Non-Negotiables & Streaks',
  todos: 'To-Do & Templates',
  mood: 'Mood & Energy Check-in',
  expenses: 'Expenses & Budget',
  journal: 'Gratitude & Brain Dump',
  challenge: 'Challenge Countdown',
  mantra: 'Personal Mantra',
};

function DashboardApp() {
  const { today, now } = useToday();
  const db = useDb();

  // null = live "today" (auto-rolls over at midnight); otherwise viewing a past day
  const [pinned, setPinned] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [detailFeature, setDetailFeature] = useState<FeatureKey | null>(null);
  const [themeOpen, setThemeOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);

  const date = pinned ?? today;
  const isToday = date === today;

  // Keep browser tab title & favicon synced with developer-locked logo
  useEffect(() => {
    document.title = `${APP_NAME} · Wellness Dashboard`;
    if (!LOGO_SRC) return;
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = LOGO_SRC;
  }, []);

  const navigateDay = (days: number) => {
    const next = shiftKey(date, days);
    if (next > today) return;
    setPinned(next === today ? null : next);
  };

  const openFeature = (feature: FeatureKey) => {
    if (feature === 'water') {
      setDetailFeature(null);
      setActiveTab('hydrate');
    } else {
      setDetailFeature(feature);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const switchTab = (tab: NavTab) => {
    setDetailFeature(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderDetailFeature = (feature: FeatureKey) => {
    switch (feature) {
      case 'water':
        return <WaterCard date={date} today={today} mode="full" />;
      case 'habits':
        return <HabitsCard date={date} today={today} />;
      case 'todos':
        return <TodoCard date={date} today={today} />;
      case 'mood':
        return <MoodCard date={date} />;
      case 'expenses':
        return <ExpenseCard date={date} />;
      case 'journal':
        return <GratitudeCard key={date} date={date} />;
      case 'challenge':
        return <ChallengeCard today={today} />;
      case 'mantra':
        return <QuoteCard />;
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] pb-24 text-[var(--text)] transition-colors duration-500 md:pb-12">
      {/* Sticky Android-style Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)]/60 bg-[var(--bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-8">
          {detailFeature ? (
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDetailFeature(null)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--card)] transition hover:bg-[var(--accent-soft)] active:scale-95"
                aria-label="Back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate font-serif text-lg font-semibold leading-tight">
                  {FEATURE_TITLES[detailFeature]}
                </p>
                <p className="truncate text-[11px] text-[var(--muted)]">
                  {isToday ? 'Today' : formatLongDate(date)} · saved on device
                </p>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => switchTab('dashboard')}
              className="flex items-center gap-3 text-left"
            >
              {LOGO_SRC ? (
                <img
                  src={LOGO_SRC}
                  alt={`${APP_NAME} logo`}
                  className="h-10 w-10 rounded-2xl object-cover shadow-md"
                />
              ) : (
                <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[var(--accent)] text-xl text-[var(--on-accent)] shadow-md">
                  🌿
                </span>
              )}
              <div>
                <p className="font-serif text-xl font-semibold leading-none">{APP_NAME}</p>
                <p className="mt-0.5 text-[11px] text-[var(--muted)]">Offline wellness · v{db.schemaVersion}</p>
              </div>
            </button>
          )}

          {/* Desktop centered pill switcher */}
          {!detailFeature && (
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] p-1 shadow-xs md:flex"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition',
                      active
                        ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-sm'
                        : 'text-[var(--muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--text)]',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          )}

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              className={btnGhost + ' px-3 py-1.5'}
              onClick={() => setBackupOpen(true)}
              aria-label="Backup and restore"
            >
              <HardDriveDownload className="h-4 w-4" />
              <span className="hidden sm:inline">Backup</span>
            </button>
            <button
              type="button"
              className={btnPrimary + ' px-3.5 py-1.5'}
              onClick={() => setThemeOpen(true)}
              aria-label="Theme settings"
            >
              <Palette className="h-4 w-4" />
              <span className="hidden sm:inline">Theme</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5 md:px-8 md:pt-7">
        {/* Single-Feature Full Detail View */}
        {detailFeature ? (
          <div className="mx-auto flex max-w-3xl flex-col gap-4">
            {/* Compact day navigation pill */}
            <div className="flex items-center justify-between rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-1.5 shadow-xs">
              <button
                type="button"
                className={btnGhost + ' px-3 py-1 text-xs'}
                onClick={() => navigateDay(-1)}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <span className="text-xs font-semibold">
                {isToday ? `Today · ${formatLongDate(date)}` : formatLongDate(date)}
              </span>
              <button
                type="button"
                className={btnGhost + ' px-3 py-1 text-xs'}
                onClick={() => navigateDay(1)}
                disabled={isToday}
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {renderDetailFeature(detailFeature)}
          </div>
        ) : activeTab === 'dashboard' ? (
          /* Tab 1: Unified Tracking Dashboard (Bento Overview) */
          <div className="grid grid-cols-1 gap-4 md:grid-cols-6 md:gap-5">
            <GreetingCard
              className="md:col-span-4"
              now={now}
              today={today}
              viewDate={date}
              onNavigate={navigateDay}
              onToday={() => setPinned(null)}
            />
            <QuoteCard className="md:col-span-2" />

            <WellnessScoreCard
              className="md:col-span-3"
              date={date}
              onOpenFeature={openFeature}
            />
            <WaterCard
              className="md:col-span-3"
              date={date}
              today={today}
              mode="compact"
              onOpenFull={() => switchTab('hydrate')}
            />

            <MoodCard className="md:col-span-3" date={date} />
            <ChallengeCard className="md:col-span-3" today={today} />

            <HabitsCard className="md:col-span-3" date={date} today={today} />
            <ExpenseCard className="md:col-span-3" date={date} />

            <TodoCard className="md:col-span-3" date={date} today={today} />
            <GratitudeCard key={date} className="md:col-span-3" date={date} />
          </div>
        ) : activeTab === 'features' ? (
          /* Tab 2: Individual Features Launcher */
          <FeaturesView
            date={date}
            today={today}
            onOpenFeature={openFeature}
            onOpenTheme={() => setThemeOpen(true)}
            onOpenBackup={() => setBackupOpen(true)}
          />
        ) : (
          /* Tab 3: Flagship Water Tracker + Haiku */
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">
                  Mindful Hydration
                </p>
                <h1 className="font-serif text-3xl font-semibold tracking-tight">Water Tracker & Haiku</h1>
              </div>
              <div className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] p-1">
                <button
                  type="button"
                  className={btnGhost + ' border-none px-2.5 py-1 text-xs'}
                  onClick={() => navigateDay(-1)}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 text-xs font-semibold">{isToday ? 'Today' : date}</span>
                <button
                  type="button"
                  className={btnGhost + ' border-none px-2.5 py-1 text-xs'}
                  onClick={() => navigateDay(1)}
                  disabled={isToday}
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <WaterCard date={date} today={today} mode="full" />
          </div>
        )}

        <footer className="mt-10 text-center text-xs text-[var(--muted)]">
          {APP_NAME} · 100% offline local database (schema v{db.schemaVersion}) · Zero network requests
        </footer>
      </main>

      {/* Android Material 3 Bottom Navigation Bar (Mobile & Tablet) */}
      <nav
        aria-label="Bottom navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--card)]/95 px-2 pt-2 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = !detailFeature && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className="flex flex-col items-center gap-1 py-1 text-[10px] font-semibold transition"
              >
                <span
                  className={cn(
                    'grid h-8 w-14 place-items-center rounded-full transition-colors',
                    active ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--muted)]',
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className={active ? 'text-[var(--text)]' : 'text-[var(--muted)]'}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <ThemeDrawer open={themeOpen} onClose={() => setThemeOpen(false)} />
      <BackupModal open={backupOpen} onClose={() => setBackupOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <DashboardApp />
    </ThemeProvider>
  );
}
