import { db } from './db'
import {
  BACKGROUNDS,
  CATEGORIES,
  FASTENERS,
  FONTS,
  FRAMES,
  PRIORITIES,
  boardWithDefaults,
  itemWithDefaults,
  type Board,
  type Item,
  type StoredImage,
} from './types'

const FORMAT = 'visionboard'
/** 1 : première version. 2 : fonds, polices, cadres et fixations. 3 : plusieurs tableaux, citations. 4 : tâches et notes. */
const VERSION = 4

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** Sans `fetch`, qui échoue dans Chrome sur les grandes images quand le disque est presque plein. */
function fromDataUrl(url: string): Blob {
  const comma = url.indexOf(',')
  const type = url.slice('data:'.length, comma).replace(/;base64$/, '')
  try {
    return new Blob([Uint8Array.from(atob(url.slice(comma + 1)), (c) => c.charCodeAt(0))], { type })
  } catch {
    throw new Error('Une image de cette sauvegarde est abîmée.')
  }
}

/** Sauvegarde de tous les tableaux. */
export async function exportBackup(): Promise<Blob> {
  const [boards, items, images] = await Promise.all([
    db.boards.toArray(),
    db.items.toArray(),
    db.images.toArray(),
  ])
  const used = new Set(items.flatMap((i) => (i.type === 'image' ? [i.imageId] : [])))
  const encoded = await Promise.all(
    images.filter((i) => used.has(i.id)).map(async (i) => ({ id: i.id, data: await toDataUrl(i.blob) })),
  )
  return new Blob([JSON.stringify({ format: FORMAT, version: VERSION, boards, items, images: encoded })], {
    type: 'application/json',
  })
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
/** Champ absent des anciennes sauvegardes, sinon valeur connue. */
const isOptionalKey = (v: unknown, of: object) => v === undefined || (isStr(v) && Object.hasOwn(of, v))

function isBoard(v: unknown): v is Omit<Board, 'background'> & Partial<Board> {
  return isObj(v) && isStr(v.id) && isStr(v.title) && isNum(v.createdAt) && isOptionalKey(v.background, BACKGROUNDS)
}

const isSubStep = (v: unknown): v is Obj => isObj(v) && isStr(v.id) && isStr(v.label) && typeof v.done === 'boolean'

/** Échéance, priorité et sous-tâches datent de la version 4. */
const isStep = (v: unknown) =>
  isSubStep(v) &&
  (v.due === undefined || isStr(v.due)) &&
  isOptionalKey(v.priority, PRIORITIES) &&
  (v.subs === undefined || (Array.isArray(v.subs) && v.subs.every(isSubStep)))

function isItem(v: unknown): v is Item {
  if (!isObj(v) || !isStr(v.id)) return false
  if (![v.x, v.y, v.width, v.height, v.rotation, v.zIndex].every(isNum)) return false
  if (v.notes !== undefined && !isStr(v.notes)) return false
  if (v.steps !== undefined && !(Array.isArray(v.steps) && v.steps.every(isStep))) return false
  switch (v.type) {
    case 'image':
      return (
        isStr(v.imageId) &&
        isStr(v.alt) &&
        isOptionalKey(v.frame, FRAMES) &&
        isOptionalKey(v.fastener, FASTENERS) &&
        (v.caption === undefined || isStr(v.caption))
      )
    case 'text':
      return isStr(v.text) && isNum(v.fontSize) && isStr(v.color) && isOptionalKey(v.font, FONTS)
    case 'quote':
      return isStr(v.custom) && isNum(v.fontSize) && isStr(v.color) && isStr(v.font) && Object.hasOwn(FONTS, v.font)
    case 'goal':
      return (
        isStr(v.title) &&
        isStr(v.category) &&
        Object.hasOwn(CATEGORIES, v.category) &&
        isStr(v.due) &&
        isNum(v.progress) &&
        isOptionalKey(v.fastener, FASTENERS) &&
        Array.isArray(v.steps)
      )
    default:
      return false
  }
}

export interface Backup {
  boards: Board[]
  items: Item[]
  images: StoredImage[]
}

/** Lit et vérifie une sauvegarde en entier, sans toucher aux tableaux actuels. */
export async function readBackup(file: File): Promise<Backup> {
  let data: unknown
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error('Ce fichier n’est pas une sauvegarde lisible.')
  }
  if (!isObj(data) || data.format !== FORMAT) throw new Error('Ce fichier n’est pas une sauvegarde de vision board.')
  if (!isNum(data.version) || data.version < 1) throw new Error('Cette sauvegarde est incomplète ou abîmée.')
  if (data.version > VERSION) throw new Error('Cette sauvegarde vient d’une version plus récente de l’application.')
  const { items, images } = data
  // Avant la version 3, une sauvegarde contenait un seul tableau.
  const boards = data.version < 3 ? [data.board] : data.boards
  if (
    !Array.isArray(boards) || boards.length === 0 || !boards.every(isBoard) ||
    !Array.isArray(items) || !items.every(isItem) ||
    !Array.isArray(images) ||
    !images.every((i) => isObj(i) && isStr(i.id) && isStr(i.data) && i.data.startsWith('data:image/'))
  ) {
    throw new Error('Cette sauvegarde est incomplète ou abîmée.')
  }
  const boardIds = new Set(boards.map((b) => b.id))
  if (items.some((i) => !boardIds.has(i.boardId))) throw new Error('Cette sauvegarde est incomplète ou abîmée.')
  const blobs = (images as { id: string; data: string }[]).map((i) => ({ id: i.id, blob: fromDataUrl(i.data) }))
  const known = new Set(blobs.map((b) => b.id))
  if (items.some((i) => i.type === 'image' && !known.has(i.imageId))) {
    throw new Error('Il manque des images dans cette sauvegarde.')
  }
  return { boards: boards.map(boardWithDefaults), items: items.map(itemWithDefaults), images: blobs }
}

/**
 * Ajoute les tableaux de la sauvegarde sans jamais toucher aux tableaux existants :
 * tout reçoit de nouveaux identifiants. Renvoie le tableau ajouté le plus rempli.
 */
export async function importBackup({ boards, items, images }: Backup): Promise<string> {
  const boardIds = new Map(boards.map((b) => [b.id, crypto.randomUUID() as string]))
  const imageIds = new Map(images.map((i) => [i.id, crypto.randomUUID() as string]))
  await db.transaction('rw', db.boards, db.items, db.images, async () => {
    let existing = await db.boards.toArray()
    // Premier lancement : inutile de garder le tableau vide créé d'office.
    if (existing.length === 1 && existing[0].title === 'Ma vision' && (await db.items.count()) === 0) {
      await db.boards.clear()
      existing = []
    }
    const titles = new Set(existing.map((b) => b.title))
    await db.boards.bulkAdd(
      boards.map((b) => ({
        ...b,
        id: boardIds.get(b.id)!,
        title: titles.has(b.title) ? `${b.title} (importé)` : b.title,
      })),
    )
    await db.items.bulkAdd(
      items.map((i) => {
        const copy = { ...i, id: crypto.randomUUID(), boardId: boardIds.get(i.boardId)! }
        return copy.type === 'image' ? { ...copy, imageId: imageIds.get(copy.imageId)! } : copy
      }),
    )
    await db.images.bulkAdd(images.map((i) => ({ ...i, id: imageIds.get(i.id)! })))
  })
  // Ouvrir un tableau vide laisserait croire que l'import a échoué.
  const count = (board: Board) => items.filter((i) => i.boardId === board.id).length
  const fullest = boards.reduce((best, b) => (count(b) > count(best) ? b : best))
  return boardIds.get(fullest.id)!
}
