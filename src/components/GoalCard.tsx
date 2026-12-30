import { useStore } from '../store'
import { CATEGORIES, goalProgress, type GoalItem } from '../types'

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function GoalCard({ goal }: { goal: GoalItem }) {
  const update = useStore((s) => s.update)
  const category = CATEGORIES[goal.category]
  const progress = goalProgress(goal)
  const late = goal.due !== '' && goal.due < today() && progress < 100

  return (
    <article className="rounded-lg bg-white p-4 shadow-md">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold" style={{ color: category.color }}>
          {category.label}
        </span>
        {goal.due && (
          <span className={late ? 'font-semibold text-red-700' : 'text-muted'}>
            {late && 'En retard, '}
            {dateFormat.format(new Date(`${goal.due}T00:00`))}
          </span>
        )}
      </div>
      <h2 className="mt-1 text-lg leading-snug font-semibold break-words">{goal.title || 'Objectif sans titre'}</h2>

      {goal.steps.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {goal.steps.map((step) => (
            <li key={step.id}>
              <label className="flex cursor-pointer items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0"
                  style={{ accentColor: category.color }}
                  checked={step.done}
                  onChange={(e) =>
                    update(goal.id, {
                      steps: goal.steps.map((s) => (s.id === step.id ? { ...s, done: e.target.checked } : s)),
                    })
                  }
                />
                <span className={`min-w-0 break-words ${step.done ? 'text-muted line-through' : ''}`}>
                  {step.label || 'Étape sans nom'}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-center gap-3">
        <div
          role="progressbar"
          aria-label="Progression"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 flex-1 overflow-hidden rounded-full bg-line"
        >
          <div
            className="h-full rounded-full transition-[width] motion-reduce:transition-none"
            style={{ width: `${progress}%`, background: category.color }}
          />
        </div>
        <span className="text-sm font-semibold tabular-nums">{progress} %</span>
      </div>
    </article>
  )
}
