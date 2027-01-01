import { create } from 'zustand'
import { FIRST_BOARD_ID, db, removeOrphanImages } from './db'
import { SURFACE, boardWithDefaults, itemWithDefaults, type Board, type Item } from './types'

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never
export type NewItem = DistributiveOmit<Item, 'id' | 'boardId' | 'zIndex' | 'notes' | 'steps'> & Partial<Pick<Item, 'notes' | 'steps'>>

interface Notice {
  message: string
  undo?: () => void
}

interface Snapshot {
  board: Board
  items: Item[]
}

const CURRENT_KEY = 'visionboard:current'
const HISTORY_LIMIT = 100
/** Délai pendant lequel des modifications de même nature (frappe, curseur) forment une seule action. */
const MERGE_MS = 1000

interface State {
  board: Board | null
  items: Item[]
  selectedId: string | null
  /** Élément en cours d'édition (texte sur place, objectif dans le panneau). */
  editingId: string | null
  notice: Notice | null
  /** Plein écran sans aucun bouton. */
  presenting: boolean
  past: Snapshot[]
  future: Snapshot[]
  loadError: string | null
  /** Ouvre un tableau ; sans identifiant, le dernier ouvert. */
  load: (boardId?: string) => Promise<void>
  createBoard: () => Promise<void>
  deleteBoard: (id: string) => Promise<void>
  updateBoard: (patch: Partial<Pick<Board, 'title' | 'background'>>, mergeKey?: string) => void
  add: (item: NewItem, edit?: boolean) => void
  /** Avec `mergeKey`, des appels rapprochés de même clé s'annulent en une seule fois. */
  update: (id: string, patch: Partial<Item>, mergeKey?: string) => void
  remove: (id: string) => void
  duplicate: (id: string) => void
  restack: (id: string, to: 'front' | 'back') => void
  select: (id: string | null) => void
  edit: (id: string | null) => void
  notify: (notice: Notice | null) => void
  present: (on: boolean) => void
  undo: () => void
  redo: () => void
}

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max)

/** Garde toujours une partie de l'élément atteignable sur le tableau. */
function keepReachable<T extends Item>(item: T): T {
  const top = item.type === 'image' ? -item.height / 2 : 0
  return {
    ...item,
    x: clamp(item.x, -item.width / 2, SURFACE.width - item.width / 2),
    y: clamp(item.y, top, SURFACE.height - 60),
  }
}

export const useStore = create<State>()((set, get) => {
  function persist(write: Promise<unknown>) {
    write.catch((error: unknown) => {
      console.error(error)
      set({ notice: { message: 'Enregistrement impossible : cette modification sera perdue au rechargement. L’espace disque est peut-être plein.' } })
    })
  }

  let lastMerge = { key: '', time: 0 }

  /** À appeler juste avant chaque modification. */
  function record(mergeKey = '') {
    const { board, items, past, notice } = get()
    if (!board) return
    const merged = mergeKey !== '' && mergeKey === lastMerge.key && Date.now() - lastMerge.time < MERGE_MS
    lastMerge = { key: mergeKey, time: Date.now() }
    set({
      past: merged ? past : [...past, { board, items }].slice(-HISTORY_LIMIT),
      future: [],
      // Le bouton « Annuler la suppression » viserait désormais une autre action.
      notice: notice?.undo ? null : notice,
    })
  }

  function restore(target: Snapshot, stacks: Pick<State, 'past' | 'future'>) {
    const { items, selectedId, notice } = get()
    const current = new Map(items.map((i) => [i.id, i]))
    const kept = new Set(target.items.map((i) => i.id))
    const changed = target.items.filter((i) => current.get(i.id) !== i)
    const removed = items.filter((i) => !kept.has(i.id)).map((i) => i.id)
    lastMerge = { key: '', time: 0 }
    set({
      ...target,
      ...stacks,
      selectedId: changed.length === 1 ? changed[0].id : selectedId && kept.has(selectedId) ? selectedId : null,
      editingId: null,
      notice: notice?.undo ? null : notice,
    })
    persist(
      db.transaction('rw', db.boards, db.items, async () => {
        await db.boards.put(target.board)
        await db.items.bulkPut(changed)
        await db.items.bulkDelete(removed)
      }),
    )
  }

  const topZ = () => Math.max(0, ...get().items.map((i) => i.zIndex))

  function insert(item: Item) {
    record()
    set((s) => ({ items: [...s.items, item] }))
    persist(db.items.put(item))
  }

  return {
    board: null,
    items: [],
    selectedId: null,
    editingId: null,
    notice: null,
    presenting: false,
    past: [],
    future: [],
    loadError: null,

    async load(boardId) {
      try {
        const wanted = boardId ?? localStorage.getItem(CURRENT_KEY)
        const stored = (wanted && (await db.boards.get(wanted))) || (await db.boards.orderBy('createdAt').first())
        const board = boardWithDefaults(stored ?? { id: FIRST_BOARD_ID, title: 'Ma vision', createdAt: Date.now() })
        if (!stored) await db.boards.put(board)
        await removeOrphanImages()
        const items = (await db.items.where('boardId').equals(board.id).toArray()).map(itemWithDefaults)
        localStorage.setItem(CURRENT_KEY, board.id)
        set({ board, items, past: [], future: [], selectedId: null, editingId: null, loadError: null })
      } catch (error) {
        console.error(error)
        set({ loadError: error instanceof Error ? error.message : String(error) })
      }
    },

    async createBoard() {
      const board = boardWithDefaults({
        id: crypto.randomUUID(),
        title: 'Nouveau tableau',
        createdAt: Date.now(),
        background: get().board?.background,
      })
      await db.boards.add(board)
      await get().load(board.id)
    },

    async deleteBoard(id) {
      await db.transaction('rw', db.boards, db.items, async () => {
        await db.items.where('boardId').equals(id).delete()
        await db.boards.delete(id)
      })
      if (get().board?.id === id) await get().load()
    },

    updateBoard(patch, mergeKey) {
      const board = get().board
      if (!board) return
      record(mergeKey)
      const next = { ...board, ...patch }
      set({ board: next })
      persist(db.boards.put(next))
    },

    add(fields, edit = false) {
      const board = get().board
      if (!board) return
      const item = keepReachable({
        notes: '',
        steps: [],
        ...fields,
        id: crypto.randomUUID(),
        boardId: board.id,
        zIndex: topZ() + 1,
      } as Item)
      insert(item)
      set({ selectedId: item.id, editingId: edit ? item.id : null })
    },

    update(id, patch, mergeKey) {
      const current = get().items.find((i) => i.id === id)
      if (!current) return
      const next = keepReachable({ ...current, ...patch } as Item)
      if ((Object.keys(next) as (keyof Item)[]).every((key) => next[key] === current[key])) return
      record(mergeKey && `${id}:${mergeKey}`)
      set((s) => ({ items: s.items.map((i) => (i.id === id ? next : i)) }))
      persist(db.items.put(next))
    },

    remove(id) {
      const item = get().items.find((i) => i.id === id)
      if (!item) return
      record()
      set((s) => ({
        items: s.items.filter((i) => i.id !== id),
        selectedId: s.selectedId === id ? null : s.selectedId,
        editingId: s.editingId === id ? null : s.editingId,
        notice: {
          message: 'Élément supprimé.',
          undo: () => get().undo(),
        },
      }))
      // L'image reste en base jusqu'au prochain démarrage : l'historique peut encore la rappeler.
      persist(db.items.delete(id))
    },

    duplicate(id) {
      const item = get().items.find((i) => i.id === id)
      if (item) get().add({ ...structuredClone(item), x: item.x + 24, y: item.y + 24 })
    },

    restack(id, to) {
      const lowest = Math.min(0, ...get().items.map((i) => i.zIndex))
      get().update(id, { zIndex: to === 'front' ? topZ() + 1 : lowest - 1 })
    },

    select: (id) => set((s) => ({ selectedId: id, editingId: s.editingId === id ? id : null })),
    edit: (id) => set((s) => ({ editingId: id, selectedId: id ?? s.selectedId })),
    notify: (notice) => set({ notice }),
    present: (on) => set({ presenting: on, selectedId: null, editingId: null, notice: null }),

    undo() {
      const { board, items, past, future } = get()
      const target = past.at(-1)
      if (board && target) restore(target, { past: past.slice(0, -1), future: [...future, { board, items }] })
    },

    redo() {
      const { board, items, past, future } = get()
      const target = future.at(-1)
      if (board && target) restore(target, { past: [...past, { board, items }], future: future.slice(0, -1) })
    },
  }
})
