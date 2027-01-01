import type { Item, Step } from './types'

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

/** Date lisible à partir de AAAA-MM-JJ. */
export const formatDate = (date: string) => dateFormat.format(new Date(`${date}T00:00`))

export const newStep = (label: string): Step => ({
  id: crypto.randomUUID(),
  label,
  done: false,
  due: '',
  priority: 'none',
  subs: [],
})

/** Terminer une tâche termine aussi ses sous-tâches. */
export function toggleStep(steps: Step[], id: string, done: boolean): Step[] {
  return steps.map((s) =>
    s.id === id ? { ...s, done, subs: done ? s.subs.map((sub) => ({ ...sub, done })) : s.subs } : s,
  )
}

/** Place une tâche à la position d'une autre. */
export function moveStep(steps: Step[], id: string, targetId: string): Step[] {
  const from = steps.findIndex((s) => s.id === id)
  const to = steps.findIndex((s) => s.id === targetId)
  if (from === -1 || to === -1 || from === to) return steps
  const next = [...steps]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

/** Nom d'un élément, pour le titre de sa page. */
export function itemTitle(item: Item): string {
  switch (item.type) {
    case 'image':
      return item.caption || item.alt || 'Image'
    case 'text':
      return item.text.trim() || 'Texte vide'
    case 'quote':
      return 'Citation du jour'
    case 'goal':
      return item.title || 'Objectif sans titre'
  }
}
