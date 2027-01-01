import { openPage } from '../route'
import { useStore } from '../store'
import { CATEGORIES, type Category, type GoalItem } from '../types'

export function GoalEditor({ goal }: { goal: GoalItem }) {
  const { update, edit } = useStore.getState()
  const save = (patch: Partial<GoalItem>, mergeKey?: string) => update(goal.id, patch, mergeKey)

  return (
    <aside
      aria-label="Modifier l’objectif"
      className="flex w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l border-line bg-white p-5"
      onKeyDown={(e) => e.key === 'Escape' && edit(null)}
    >
      <label className="block space-y-1 text-sm font-medium">
        <span>Objectif</span>
        <textarea
          autoFocus
          rows={2}
          className="field font-normal"
          placeholder="Courir un semi-marathon"
          value={goal.title}
          onChange={(e) => save({ title: e.target.value }, 'title')}
        />
      </label>
      <label className="block space-y-1 text-sm font-medium">
        <span>Catégorie</span>
        <select
          className="field font-normal"
          value={goal.category}
          onChange={(e) => save({ category: e.target.value as Category })}
        >
          {Object.entries(CATEGORIES).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1 text-sm font-medium">
        <span>Échéance</span>
        <input type="date" className="field font-normal" value={goal.due} onChange={(e) => save({ due: e.target.value }, 'due')} />
      </label>

      <div className="space-y-2 text-sm">
        <h3 className="font-medium">Tâches et notes</h3>
        {goal.steps.length > 0 && (
          <p className="text-muted">
            {goal.steps.filter((s) => s.done).length} sur {goal.steps.length} terminée(s)
          </p>
        )}
        <button className="btn" onClick={() => openPage(goal.id)}>Ouvrir la page</button>
      </div>

      {goal.steps.length === 0 && (
        <label className="block space-y-1 text-sm font-medium">
          <span>Progression : {goal.progress} %</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            className="w-full accent-accent"
            value={goal.progress}
            onChange={(e) => save({ progress: Number(e.target.value) }, 'progress')}
          />
        </label>
      )}

      <button className="btn btn-primary mt-2 justify-center" onClick={() => edit(null)}>
        Fermer
      </button>
    </aside>
  )
}
