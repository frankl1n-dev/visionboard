import { useState } from 'react'
import { useStore } from '../store'
import { CATEGORIES, type Category, type GoalItem } from '../types'

export function GoalEditor({ goal }: { goal: GoalItem }) {
  const { update, edit } = useStore.getState()
  const [newStep, setNewStep] = useState('')
  const save = (patch: Partial<GoalItem>, mergeKey?: string) => update(goal.id, patch, mergeKey)

  function addStep(e: React.FormEvent) {
    e.preventDefault()
    const label = newStep.trim()
    if (!label) return
    save({ steps: [...goal.steps, { id: crypto.randomUUID(), label, done: false }] })
    setNewStep('')
  }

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
        <h3 className="font-medium">Étapes</h3>
        {goal.steps.map((step, index) => (
          <div key={step.id} className="flex gap-2">
            <input
              className="field"
              aria-label={`Étape ${index + 1}`}
              value={step.label}
              onChange={(e) =>
                save(
                  { steps: goal.steps.map((s) => (s.id === step.id ? { ...s, label: e.target.value } : s)) },
                  `step-${step.id}`,
                )
              }
            />
            <button
              className="btn"
              aria-label={`Retirer l’étape ${index + 1}`}
              onClick={() => save({ steps: goal.steps.filter((s) => s.id !== step.id) })}
            >
              Retirer
            </button>
          </div>
        ))}
        <form className="flex gap-2" onSubmit={addStep}>
          <input
            className="field"
            aria-label="Nouvelle étape"
            placeholder="Nouvelle étape"
            value={newStep}
            onChange={(e) => setNewStep(e.target.value)}
          />
          <button className="btn">Ajouter</button>
        </form>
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
