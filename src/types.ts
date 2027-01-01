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

export const BACKGROUNDS = {
  pointille: { label: 'Pointillé', className: 'bg-board-pointille', dark: false },
  uni: { label: 'Blanc uni', className: 'bg-board-uni', dark: false },
  liege: { label: 'Liège', className: 'bg-board-liege', dark: false },
  lin: { label: 'Lin', className: 'bg-board-lin', dark: false },
  ciel: { label: 'Ciel', className: 'bg-board-ciel', dark: false },
  nuit: { label: 'Nuit', className: 'bg-board-nuit', dark: true },
} as const

export type Background = keyof typeof BACKGROUNDS

export const FONTS = {
  serif: { label: 'Classique', className: 'font-serif' },
  sans: { label: 'Moderne', className: 'font-sans' },
  hand: { label: 'Manuscrite', className: 'font-hand' },
  display: { label: 'Affiche', className: 'font-display' },
} as const

export type Font = keyof typeof FONTS

export const FRAMES = { none: 'Aucun', polaroid: 'Polaroid' } as const
export type Frame = keyof typeof FRAMES

export const FASTENERS = { none: 'Aucune', pin: 'Punaise', tape: 'Ruban adhésif' } as const
export type Fastener = keyof typeof FASTENERS

/** La clé est la couleur enregistrée ; `onDark` la remplace sur un fond sombre pour rester lisible. */
export const TEXT_COLORS = [
  { value: '#1d2a28', label: 'Neutre', onDark: '#f3f5f4' },
  { value: '#2f6f62', label: 'Vert', onDark: '#86cdbd' },
  { value: '#2b5fa8', label: 'Bleu', onDark: '#93bdf5' },
  { value: '#b03a5b', label: 'Rose', onDark: '#f29ab3' },
  { value: '#8a6410', label: 'Ocre', onDark: '#e6bd62' },
]

export function displayColor(value: string, dark: boolean): string {
  return (dark && TEXT_COLORS.find((c) => c.value === value)?.onDark) || value
}

export interface Board {
  id: string
  title: string
  createdAt: number
  background: Background
}

export interface StoredImage {
  id: string
  blob: Blob
}

export const PRIORITIES = {
  none: { label: 'Aucune', color: '#2f6f62' },
  haute: { label: 'Haute', color: '#b3261e' },
  moyenne: { label: 'Moyenne', color: '#96590a' },
  basse: { label: 'Basse', color: '#2b5fa8' },
} as const

export type Priority = keyof typeof PRIORITIES

export interface SubStep {
  id: string
  label: string
  done: boolean
}

/** Tâche d'un élément ; sur un objectif, c'est aussi une étape affichée sur la carte. */
export interface Step extends SubStep {
  /** Date au format AAAA-MM-JJ, ou chaîne vide. */
  due: string
  priority: Priority
  subs: SubStep[]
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
  notes: string
  steps: Step[]
}

export interface ImageItem extends ItemBase {
  type: 'image'
  imageId: string
  alt: string
  frame: Frame
  /** Légende manuscrite, affichée seulement sur un polaroid. */
  caption: string
  fastener: Fastener
}

export interface TextItem extends ItemBase {
  type: 'text'
  text: string
  fontSize: number
  font: Font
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
  fastener: Fastener
}

export interface QuoteItem extends ItemBase {
  type: 'quote'
  /** Phrases personnelles, une par ligne ; vide pour la liste intégrée. */
  custom: string
  fontSize: number
  font: Font
  color: string
}

export type Item = ImageItem | TextItem | GoalItem | QuoteItem
export type Geometry = Pick<ItemBase, 'x' | 'y' | 'width' | 'height' | 'rotation'>

/** Complète un tableau créé avant l'ajout des fonds. */
export function boardWithDefaults(board: Omit<Board, 'background'> & Partial<Board>): Board {
  return { ...board, background: board.background ?? 'pointille' }
}

/** Complète un élément créé avant l'ajout des polices, cadres, fixations, tâches et notes. */
export function itemWithDefaults(stored: Item): Item {
  const item: Item = {
    ...stored,
    notes: stored.notes ?? '',
    steps: (stored.steps ?? []).map((s) => ({ ...s, due: s.due ?? '', priority: s.priority ?? 'none', subs: s.subs ?? [] })),
  }
  switch (item.type) {
    case 'image':
      return { ...item, frame: item.frame ?? 'none', caption: item.caption ?? '', fastener: item.fastener ?? 'none' }
    case 'text':
      return { ...item, font: item.font ?? 'serif' }
    case 'quote':
      return item
    case 'goal':
      return { ...item, fastener: item.fastener ?? 'none' }
  }
}

/** Change de cadre en gardant les proportions de la photo (marges : 5 % de la largeur, 20 % en bas). */
export function reframe(item: ImageItem, frame: Frame): Partial<ImageItem> {
  if (frame === item.frame) return {}
  const height = frame === 'polaroid' ? item.height * 0.9 + item.width * 0.25 : (item.height - item.width * 0.25) / 0.9
  return { frame, height: Math.max(40, Math.round(height)) }
}

export const stepsProgress = (steps: Step[]) => Math.round((steps.filter((s) => s.done).length / steps.length) * 100)

export function goalProgress(goal: GoalItem): number {
  return goal.steps.length === 0 ? goal.progress : stepsProgress(goal.steps)
}
