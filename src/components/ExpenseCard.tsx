import { useState, type FormEvent } from 'react';
import { Card, ProgressBar, btnPrimary, iconBtn, inputClass, money } from './ui';
import { Donut } from './visuals';
import { useDb } from '../db/hooks';
import { expensesFor, getSetting } from '../db/selectors';
import { addExpense, deleteExpense, setSetting } from '../db/repository';
import { EXPENSE_CATEGORIES, SETTING_KEYS, type ExpenseCategory } from '../models/types';

export function ExpenseCard({ className, date }: { className?: string; date: string }) {
  const db = useDb();
  const items = expensesFor(db, date);
  const total = items.reduce((s, e) => s + e.amount, 0);
  const budget = getSetting<number>(db, SETTING_KEYS.dailyBudget, 0);
  const pct = budget > 0 ? (total / budget) * 100 : 0;
  const over = budget > 0 && total > budget;
  const breakdown = EXPENSE_CATEGORIES.map((c) => ({
    ...c,
    label: c.id,
    value: items.filter((i) => i.category === c.id).reduce((s, i) => s + i.amount, 0),
  })).filter((c) => c.value > 0);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [error, setError] = useState('');
  const [budgetDraft, setBudgetDraft] = useState(budget > 0 ? String(budget) : '');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!title.trim()) return setError('Give the expense a title.');
    if (!(value > 0)) return setError('Enter an amount greater than 0.');
    setError('');
    addExpense({ date, title, amount: value, category });
    setTitle('');
    setAmount('');
  };

  return (
    <Card
      className={className}
      title="Expenses"
      icon="🧾"
      subtitle="Spending for this day"
    >
      {/* Donut + total */}
      <div className="flex items-center gap-4 rounded-3xl bg-[var(--bg)] p-4">
        <Donut segments={breakdown.length ? breakdown.map((b) => ({ value: b.value, color: b.color, label: b.label })) : [{ value: 0, color: 'transparent', label: 'none' }]} size={104} stroke={14}>
          <div className="leading-none">
            <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">{breakdown.length ? 'Items' : 'Empty'}</div>
            <div className="mt-1 font-serif text-lg font-semibold">{items.length}</div>
          </div>
        </Donut>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] uppercase tracking-wider text-[var(--muted)]">Today&apos;s total</div>
          <div className="font-serif text-3xl font-semibold leading-tight tabular-nums" style={{ color: over ? '#c2553f' : 'var(--text)' }}>
            {money.format(total)}
          </div>
          {budget > 0 ? (
            <p className="mt-1 text-xs" style={{ color: over ? '#c2553f' : 'var(--muted)' }}>
              {over ? `Over budget by ${money.format(total - budget)}` : `${money.format(budget - total)} left of ${money.format(budget)}`}
            </p>
          ) : (
            <p className="mt-1 text-xs text-[var(--muted)]">Set a daily budget below to track progress.</p>
          )}
        </div>
      </div>

      {budget > 0 && <ProgressBar percent={pct} color={over ? '#c2553f' : undefined} />}

      {/* Category legend */}
      {breakdown.length > 0 && (
        <ul className="grid grid-cols-2 gap-2">
          {breakdown.map((c) => (
            <li key={c.id} className="flex items-center justify-between rounded-2xl bg-[var(--bg)] px-3 py-2 text-xs">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} aria-hidden />
                {c.emoji} {c.id}
              </span>
              <span className="tabular-nums text-[var(--muted)]">{total ? Math.round((c.value / total) * 100) : 0}%</span>
            </li>
          ))}
        </ul>
      )}

      <form className="grid grid-cols-2 gap-2" onSubmit={submit}>
        <input className={inputClass + ' col-span-2'} placeholder="What did you spend on?" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} />
        <input className={inputClass} type="number" inputMode="decimal" step="0.01" min="0" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)} aria-label="Category">
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>{c.emoji} {c.id}</option>
          ))}
        </select>
        <button type="submit" className={btnPrimary + ' col-span-2'}>Add expense</button>
        {error && <p className="col-span-2 text-xs text-[#c2553f]">{error}</p>}
      </form>

      <ul className="flex max-h-48 flex-col gap-2 overflow-y-auto pr-1">
        {items.length === 0 && <li className="py-3 text-center text-sm text-[var(--muted)]">Nothing logged yet today.</li>}
        {items.map((e) => {
          const meta = EXPENSE_CATEGORIES.find((c) => c.id === e.category);
          return (
            <li key={e.id} className="flex items-center gap-3 rounded-2xl bg-[var(--bg)] px-3 py-2.5">
              <span className="text-lg" aria-hidden>{meta?.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{e.title}</p>
                <p className="text-[11px] text-[var(--muted)]">{e.category}</p>
              </div>
              <span className="text-sm font-semibold tabular-nums">{money.format(e.amount)}</span>
              <button type="button" className={iconBtn} onClick={() => deleteExpense(e.id)} aria-label={`Delete ${e.title}`}>✕</button>
            </li>
          );
        })}
      </ul>

      <form
        className="flex items-center gap-2 border-t border-[var(--border)] pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          setSetting(SETTING_KEYS.dailyBudget, Math.max(0, Number(budgetDraft) || 0));
        }}
      >
        <label className="flex-1 text-xs text-[var(--muted)]" htmlFor="daily-budget">Daily budget (0 = none)</label>
        <input id="daily-budget" className={inputClass + ' w-28'} type="number" min="0" step="1" value={budgetDraft} onChange={(e) => setBudgetDraft(e.target.value)} />
        <button type="submit" className={btnPrimary}>Set</button>
      </form>
    </Card>
  );
}
