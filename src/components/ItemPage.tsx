import { useState } from 'react'
import { useImageUrl } from '../images'
import { quoteOfDay, useToday } from '../quotes'
import { closePage } from '../route'
import { useStore } from '../store'
import { formatDate, itemTitle, moveStep, newStep, toggleStep } from '../tasks'
import { CATEGORIES, PRIORITIES, goalProgress, stepsProgress, type Item, type Priority, type Step } from '../types'

/** Page de gestion d'un élément : tâches et notes. */
export function ItemPage({ item }: { item: Item }) {
  const update = useStore((s) => s.update)
  return (
    <div data-page className="fixed inset-0 z-5 overflow-y-auto bg-paper">
      <div className="mx-auto max-w-6xl px-5 py-6 sm:px-8">
        <button className="btn" onClick={closePage}>Retour au tableau</button>
        <Header item={item} />
        <div className="mt-8 grid gap-x-10 gap-y-8 lg:grid-cols-[3fr_2fr]">
          <Tasks itemId={item.id} steps={item.steps} />
          <section>
            <h2 className="text-lg font-semibold">
              <label htmlFor="notes">Notes</label>
            </h2>
            <textarea
              id="notes"
              className="mt-3 block min-h-80 w-full resize-y rounded-md border border-line bg-white p-4 leading-relaxed [field-sizing:content]"
              placeholder="Idées, liens, budget, prochaines décisions…"
              value={item.notes}
              onChange={(e) => update(item.id, { notes: e.target.value }, 'notes')}
            />
            <p className="mt-2 text-sm text-muted">Enregistrement automatique.</p>
          </section>
        </div>
      </div>
    </div>
  )
}

function Header({ item }: { item: Item }) {
  const today = useToday()
  const progress = item.type === 'goal' ? goalProgress(item) : item.steps.length > 0 ? stepsProgress(item.steps) : null
  const color = item.type === 'goal' ? CATEGORIES[item.category].color : 'var(--color-accent)'
  return (
    <header className="mt-6 flex flex-wrap items-center gap-5">
      {item.type === 'image' && <Thumbnail imageId={item.imageId} />}
      <div className="min-w-0 flex-1 basis-64">
        {item.type === 'goal' && (
          <p className="text-sm text-muted">
            <span className="font-semibold" style={{ color }}>{CATEGORIES[item.category].label}</span>
            {item.due && ` · ${formatDate(item.due)}`}
          </p>
        )}
        <h1 className="line-clamp-3 font-serif text-3xl leading-snug break-words">{itemTitle(item)}</h1>
        {item.type === 'quote' && <p className="mt-1 text-muted">{quoteOfDay(today, item.custom).text}</p>}
        {progress !== null && (
          <div className="mt-3 flex max-w-md items-center gap-3">
            <div
              role="progressbar"
              aria-label="Progression"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 flex-1 overflow-hidden rounded-full bg-line"
            >
              <div className="h-full rounded-full" style={{ width: `${progress}%`, background: color }} />
            </div>
            <span className="text-sm font-semibold tabular-nums">{progress} %</span>
          </div>
        )}
      </div>
    </header>
  )
}

function Thumbnail({ imageId }: { imageId: string }) {
  const url = useImageUrl(imageId)
  return url ? <img src={url} alt="" className="h-36 max-w-full rounded-md object-contain" /> : null
}

function Tasks({ itemId, steps }: { itemId: string; steps: Step[] }) {
  const { update, notify, undo } = useStore.getState()
  const [label, setLabel] = useState('')
  const [dragged, setDragged] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const open = steps.filter((s) => !s.done)
  const done = steps.filter((s) => s.done)
  const save = (next: Step[], mergeKey?: string) => update(itemId, { steps: next }, mergeKey)

  function add(e: React.FormEvent) {
    e.preventDefault()
    const text = label.trim()
    if (!text) return
    save([...steps, newStep(text)])
    setLabel('')
  }

  function endDrag() {
    setDragged(null)
    setOver(null)
  }

  const row = (step: Step, index: number, list: Step[]) => (
    <TaskRow
      step={step}
      onToggle={(value) => save(toggleStep(steps, step.id, value))}
      onChange={(patch, mergeKey) =>
        save(steps.map((s) => (s.id === step.id ? { ...s, ...patch } : s)), mergeKey && `${step.id}:${mergeKey}`)
      }
      onRemove={() => {
        save(steps.filter((s) => s.id !== step.id))
        notify({ message: 'Tâche supprimée.', undo })
      }}
      onUp={index > 0 ? () => save(moveStep(steps, step.id, list[index - 1].id)) : undefined}
      onDown={index < list.length - 1 ? () => save(moveStep(steps, step.id, list[index + 1].id)) : undefined}
      onDragStart={() => setDragged(step.id)}
      onDragEnd={endDrag}
    />
  )

  return (
    <section aria-labelledby="tasks-title">
      <h2 id="tasks-title" className="text-lg font-semibold">Tâches</h2>
      <form className="mt-3 flex gap-2" onSubmit={add}>
        <input
          autoFocus
          className="field"
          aria-label="Nouvelle tâche"
          placeholder="Ajouter une tâche, puis Entrée"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <button className="btn btn-primary">Ajouter</button>
      </form>

      {open.length > 0 && (
        <ul aria-label="Tâches à faire" className="mt-4 divide-y divide-line border-y border-line">
          {open.map((step, i) => (
            <li
              key={step.id}
              className={`${dragged === step.id ? 'opacity-40' : ''} ${over === step.id && dragged !== step.id ? 'bg-accent/10' : ''}`}
              onDragOver={(e) => {
                if (!dragged) return
                e.preventDefault()
                setOver(step.id)
              }}
              onDrop={(e) => {
                if (!dragged) return
                e.preventDefault()
                if (dragged !== step.id) save(moveStep(steps, dragged, step.id))
                endDrag()
              }}
            >
              {row(step, i, open)}
            </li>
          ))}
        </ul>
      )}
      {open.length === 0 && (
        <p className="mt-4 text-muted">
          {done.length > 0 ? 'Tout est fait.' : 'Quelle est la première petite chose à faire ?'}
        </p>
      )}

      {done.length > 0 && (
        <details className="mt-5">
          <summary className="cursor-pointer text-sm font-medium text-muted">Terminées ({done.length})</summary>
          <ul aria-label="Tâches terminées" className="mt-2 divide-y divide-line border-y border-line">
            {done.map((step, i) => (
              <li key={step.id}>{row(step, i, done)}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

interface RowProps {
  step: Step
  onToggle: (done: boolean) => void
  onChange: (patch: Partial<Step>, mergeKey?: string) => void
  onRemove: () => void
  onUp?: () => void
  onDown?: () => void
  onDragStart: () => void
  onDragEnd: () => void
}

function TaskRow({ step, onToggle, onChange, onRemove, onUp, onDown, onDragStart, onDragEnd }: RowProps) {
  const today = useToday()
  const [expanded, setExpanded] = useState(false)
  const name = step.label || 'Tâche sans nom'
  const late = !step.done && step.due !== '' && step.due < today
  const subsDone = step.subs.filter((s) => s.done).length
  const color = PRIORITIES[step.priority].color

  return (
    <div className="py-2">
      <div className="flex items-center gap-2">
        {!step.done && (
          <span
            draggable
            title="Glisser pour réorganiser"
            aria-hidden
            className="cursor-grab px-1 text-muted select-none"
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', name)
              onDragStart()
            }}
            onDragEnd={onDragEnd}
          >
            ⠿
          </span>
        )}
        <input
          type="checkbox"
          aria-label={`Terminer ${name}`}
          className="size-4.5 shrink-0"
          style={{ accentColor: color }}
          checked={step.done}
          onChange={(e) => onToggle(e.target.checked)}
        />
        <input
          aria-label="Nom de la tâche"
          className={`min-w-0 flex-1 rounded-md bg-transparent px-1.5 py-1 hover:bg-white focus:bg-white ${step.done ? 'text-muted line-through' : ''}`}
          value={step.label}
          onChange={(e) => onChange({ label: e.target.value }, 'label')}
        />
        <button className="btn" aria-expanded={expanded} aria-label={`Détails de ${name}`} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Replier' : 'Détails'}
        </button>
      </div>

      {!expanded && (step.due || step.priority !== 'none' || step.subs.length > 0) && (
        <p className="ml-14 flex flex-wrap gap-x-4 text-sm text-muted">
          {step.due && (
            <span className={late ? 'font-semibold text-red-700' : ''}>
              {late && 'En retard, '}
              {formatDate(step.due)}
            </span>
          )}
          {step.priority !== 'none' && (
            <span className="font-semibold" style={{ color }}>Priorité {PRIORITIES[step.priority].label.toLowerCase()}</span>
          )}
          {step.subs.length > 0 && <span>{subsDone}/{step.subs.length} sous-tâches</span>}
        </p>
      )}

      {expanded && (
        <div className="mt-2 ml-14 space-y-4 pb-2 text-sm">
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2">
              Échéance
              <input type="date" className="field w-auto" value={step.due} onChange={(e) => onChange({ due: e.target.value }, 'due')} />
            </label>
            <label className="flex items-center gap-2">
              Priorité
              <select
                className="field w-auto"
                value={step.priority}
                onChange={(e) => onChange({ priority: e.target.value as Priority })}
              >
                {Object.entries(PRIORITIES).map(([key, { label }]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>
          </div>
          <SubTasks step={step} onChange={onChange} />
          <div className="flex flex-wrap gap-2">
            <button className="btn" disabled={!onUp} onClick={onUp}>Monter</button>
            <button className="btn" disabled={!onDown} onClick={onDown}>Descendre</button>
            <button className="btn" onClick={onRemove}>Supprimer la tâche</button>
          </div>
        </div>
      )}
    </div>
  )
}

function SubTasks({ step, onChange }: Pick<RowProps, 'step' | 'onChange'>) {
  const [label, setLabel] = useState('')

  function add(e: React.FormEvent) {
    e.preventDefault()
    const text = label.trim()
    if (!text) return
    // Une tâche terminée à laquelle on ajoute du travail redevient à faire.
    onChange({ done: false, subs: [...step.subs, { id: crypto.randomUUID(), label: text, done: false }] })
    setLabel('')
  }

  return (
    <div className="space-y-2">
      <h3 className="font-medium">Sous-tâches</h3>
      {step.subs.map((sub) => (
        <div key={sub.id} className="flex items-center gap-2">
          <input
            type="checkbox"
            aria-label={`Terminer ${sub.label || 'la sous-tâche'}`}
            className="size-4 shrink-0 accent-accent"
            checked={sub.done}
            onChange={(e) =>
              onChange({
                done: step.done && e.target.checked,
                subs: step.subs.map((s) => (s.id === sub.id ? { ...s, done: e.target.checked } : s)),
              })
            }
          />
          <input
            aria-label="Nom de la sous-tâche"
            className={`field ${sub.done ? 'text-muted line-through' : ''}`}
            value={sub.label}
            onChange={(e) =>
              onChange(
                { subs: step.subs.map((s) => (s.id === sub.id ? { ...s, label: e.target.value } : s)) },
                `sub-${sub.id}`,
              )
            }
          />
          <button
            className="btn"
            aria-label={`Retirer ${sub.label || 'la sous-tâche'}`}
            onClick={() => onChange({ subs: step.subs.filter((s) => s.id !== sub.id) })}
          >
            Retirer
          </button>
        </div>
      ))}
      <form className="flex gap-2" onSubmit={add}>
        <input
          className="field"
          aria-label="Nouvelle sous-tâche"
          placeholder="Nouvelle sous-tâche"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <button className="btn">Ajouter</button>
      </form>
    </div>
  )
}
