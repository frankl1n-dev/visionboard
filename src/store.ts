import { create } from 'zustand'
import { BOARD_ID, db, removeOrphanImages } from './db'
import { SURFACE, boardWithDefaults, itemWithDefaults, type Board, type Item } from './types'

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never
export type NewItem = DistributiveOmit<Item, 'id' | 'boardId' | 'zIndex'>

interface Notice {
  message: string
  undo?: () => void
}

interface State {
  board: Board | null
  items: Item[]
  selectedId: string | null
  /** Élément en cours d'édition (texte sur place, objectif dans le panneau). */
  editingId: string | null
  notice: Notice | null
  /** Plein écran sans aucun bouton. */
  presenting: boolean
  loadError: string | null
  load: () => Promise<void>
  updateBoard: (patch: Partial<Pick<Board, 'title' | 'background'>>) => void
  add: (item: NewItem, edit?: boolean) => void
  update: (id: string, patch: Partial<Item>) => void
  remove: (id: string) => void
  duplicate: (id: string) => void
  restack: (id: string, to: 'front' | 'back') => void
  select: (id: string | null) => void
  edit: (id: string | null) => void
  notify: (notice: Notice | null) => void
  present: (on: boolean) => void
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

  const topZ = () => Math.max(0, ...get().items.map((i) => i.zIndex))

  function insert(item: Item) {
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
    loadError: null,

    async load() {
      try {
        const stored = await db.boards.get(BOARD_ID)
        const board = boardWithDefaults(stored ?? { id: BOARD_ID, title: 'Ma vision', createdAt: Date.now() })
        if (!stored) await db.boards.put(board)
        await removeOrphanImages()
        const items = (await db.items.where('boardId').equals(BOARD_ID).toArray()).map(itemWithDefaults)
        set({ board, items, selectedId: null, editingId: null, loadError: null })
      } catch (error) {
        console.error(error)
        set({ loadError: error instanceof Error ? error.message : String(error) })
      }
    },

    updateBoard(patch) {
      const board = get().board
      if (!board) return
      const next = { ...board, ...patch }
      set({ board: next })
      persist(db.boards.put(next))
    },

    add(fields, edit = false) {
      const item = keepReachable({
        ...fields,
        id: crypto.randomUUID(),
        boardId: BOARD_ID,
        zIndex: topZ() + 1,
      } as Item)
      insert(item)
      set({ selectedId: item.id, editingId: edit ? item.id : null })
    },

    update(id, patch) {
      const current = get().items.find((i) => i.id === id)
      if (!current) return
      const next = keepReachable({ ...current, ...patch } as Item)
      set((s) => ({ items: s.items.map((i) => (i.id === id ? next : i)) }))
      persist(db.items.put(next))
    },

    remove(id) {
      const item = get().items.find((i) => i.id === id)
      if (!item) return
      set((s) => ({
        items: s.items.filter((i) => i.id !== id),
        selectedId: s.selectedId === id ? null : s.selectedId,
        editingId: s.editingId === id ? null : s.editingId,
        notice: {
          message: 'Élément supprimé.',
          undo: () => {
            insert(item)
            set({ selectedId: item.id, notice: null })
          },
        },
      }))
      // L'image reste en base jusqu'au prochain démarrage pour permettre l'annulation.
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
  }
})
