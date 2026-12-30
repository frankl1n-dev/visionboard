export const SURFACE = { width: 2400, height: 1500 }

export const CATEGORIES = {
  sante: { label: 'Santé', color: '#2f7d4f' },
  carriere: { label: 'Carrière', color: '#2b5fa8' },
  finances: { label: 'Finances', color: '#8a6410' },
  voyages: { label: 'Voyages', color: '#0f7484' },
  relations: { label: 'Relations', color: '#b03a5b' },
  apprentissage: { label: 'Apprentissage', color: '#6b4bb0' },
  autre: { label: 'Autre', color: '#5b6966' },
} as const

export type Category = keyof typeof CATEGORIES

export const TEXT_COLORS = ['#1d2a28', '#2f6f62', '#2b5fa8', '#b03a5b', '#8a6410']

export interface Board {
  id: string
  title: string
  createdAt: number
}

export interface StoredImage {
  id: string
  blob: Blob
}

export interface Step {
  id: string
  label: string
  done: boolean
}

interface ItemBase {
  id: string
  boardId: string
  x: number
  y: number
  width: number
  /** Seules les images utilisent la hauteur ; les autres s'ajustent à leur contenu. */
  height: number
  rotation: number
  zIndex: number
}

export interface ImageItem extends ItemBase {
  type: 'image'
  imageId: string
  alt: string
}

export interface TextItem extends ItemBase {
  type: 'text'
  text: string
  fontSize: number
  color: string
}

export interface GoalItem extends ItemBase {
  type: 'goal'
  title: string
  category: Category
  /** Date au format AAAA-MM-JJ, ou chaîne vide. */
  due: string
  /** Progression manuelle, utilisée seulement quand il n'y a aucune étape. */
  progress: number
  steps: Step[]
}

export type Item = ImageItem | TextItem | GoalItem
export type Geometry = Pick<ItemBase, 'x' | 'y' | 'width' | 'height' | 'rotation'>

export function goalProgress(goal: GoalItem): number {
  if (goal.steps.length === 0) return goal.progress
  return Math.round((goal.steps.filter((s) => s.done).length / goal.steps.length) * 100)
}
