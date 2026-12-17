import { useState } from 'react';
import { Card, ProgressBar, btnGhost, btnPrimary, iconBtn, inputClass } from './ui';
import { useDb } from '../db/hooks';
import { todosFor } from '../db/selectors';
import { addTodo, applyTemplate, carryOverTodos, deleteTodo, toggleTodo, updateTodoTitle } from '../db/repository';
import { HEALTHY_TEMPLATES } from '../models/templates';
import { shiftKey } from '../lib/date';
import { cn } from '../utils/cn';

export function TodoCard({ className, date, today }: { className?: string; date: string; today: string }) {
  const db = useDb();
  const todos = todosFor(db, date);
  const doneCount = todos.filter((t) => t.done).length;
  const percent = todos.length ? (doneCount / todos.length) * 100 : 0;

  // Unfinished tasks from yesterday that are not already on today's list (rollover helper).
  const yesterday = shiftKey(today, -1);
  const todayTitles = new Set(todos.map((t) => t.title.toLowerCase()));
  const carryable =
    date === today
      ? db.tables.todos.filter((t) => t.date === yesterday && !t.done && !todayTitles.has(t.title.toLowerCase())).length
      : 0;

  const [title, setTitle] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState('');

  const flash = (msg: string) => {
    setNote(msg);
    window.setTimeout(() => setNote(''), 2500);
  };

  return (
    <Card
      className={className}
      title="To-do list"
      icon="📝"
      subtitle={todos.length ? `${doneCount} of ${todos.length} complete` : 'Plan what matters today'}
    >
      <div className="flex flex-col gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">Healthy templates</p>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {HEALTHY_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              title={tpl.description}
              onClick={() => {
                const added = applyTemplate(date, tpl.tasks);
                flash(added ? `Added ${added} task${added === 1 ? '' : 's'} from ${tpl.name}` : `${tpl.name} is already on this day`);
              }}
              className="flex shrink-0 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm font-medium transition hover:bg-[var(--accent-soft)] active:scale-95"
            >
              <span aria-hidden>{tpl.emoji}</span>
              {tpl.name}
            </button>
          ))}
        </div>
        {note && <p className="text-xs text-[var(--accent)]">{note}</p>}
      </div>

      {carryable > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--bg)] px-4 py-3 text-sm">
          <span>{carryable} unfinished from yesterday</span>
          <button
            type="button"
            className={btnGhost}
            onClick={() => {
              const n = carryOverTodos(yesterday, today);
              flash(`Carried over ${n} task${n === 1 ? '' : 's'}`);
            }}
          >
            Carry over
          </button>
        </div>
      )}

      {todos.length > 0 && <ProgressBar percent={percent} />}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          addTodo(date, title);
          setTitle('');
        }}
      >
        <input className={inputClass} placeholder="Add a task…" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        <button type="submit" className={btnPrimary} disabled={!title.trim()}>Add</button>
      </form>

      <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
        {todos.length === 0 && (
          <li className="rounded-2xl border border-dashed border-[var(--border)] px-4 py-6 text-center text-sm text-[var(--muted)]">
            No tasks yet. Add one or start with a template.
          </li>
        )}
        {todos.map((t) => (
          <li key={t.id} className="flex items-center gap-3 rounded-2xl bg-[var(--bg)] px-3 py-2.5">
            <button
              type="button"
              onClick={() => toggleTodo(t.id)}
              aria-label={t.done ? 'Mark as not done' : 'Mark as done'}
              className={cn(
                'grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-xs font-bold transition',
                t.done ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]' : 'border-[var(--muted)]',
              )}
            >
              {t.done ? '✓' : ''}
            </button>

            {editingId === t.id ? (
              <input
                autoFocus
                className={cn(inputClass, 'py-1.5')}
                value={draft}
                maxLength={120}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => {
                  updateTodoTitle(t.id, draft);
                  setEditingId(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                  if (e.key === 'Escape') setEditingId(null);
                }}
              />
            ) : (
              <span
                onDoubleClick={() => {
                  setDraft(t.title);
                  setEditingId(t.id);
                }}
                className={cn('min-w-0 flex-1 truncate text-sm', t.done && 'text-[var(--muted)] line-through')}
              >
                {t.title}
              </span>
            )}

            {editingId !== t.id && (
              <button
                type="button"
                className={iconBtn}
                aria-label="Edit task"
                onClick={() => {
                  setDraft(t.title);
                  setEditingId(t.id);
                }}
              >
                ✎
              </button>
            )}
            <button type="button" className={iconBtn} aria-label="Delete task" onClick={() => deleteTodo(t.id)}>
              ✕
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
