import { BOARD_ID, clearImageUrls, db } from './db'
import { CATEGORIES, type Board, type Item, type StoredImage } from './types'

const FORMAT = 'visionboard'
const VERSION = 1

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export async function exportBackup(): Promise<Blob> {
  const [board, items, images] = await Promise.all([
    db.boards.get(BOARD_ID),
    db.items.where('boardId').equals(BOARD_ID).toArray(),
    db.images.toArray(),
  ])
  const used = new Set(items.flatMap((i) => (i.type === 'image' ? [i.imageId] : [])))
  const encoded = await Promise.all(
    images.filter((i) => used.has(i.id)).map(async (i) => ({ id: i.id, data: await toDataUrl(i.blob) })),
  )
  return new Blob([JSON.stringify({ format: FORMAT, version: VERSION, board, items, images: encoded })], {
    type: 'application/json',
  })
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function isItem(v: unknown): v is Item {
  if (!isObj(v) || !isStr(v.id)) return false
  if (![v.x, v.y, v.width, v.height, v.rotation, v.zIndex].every(isNum)) return false
  switch (v.type) {
    case 'image':
      return isStr(v.imageId) && isStr(v.alt)
    case 'text':
      return isStr(v.text) && isNum(v.fontSize) && isStr(v.color)
    case 'goal':
      return (
        isStr(v.title) &&
        isStr(v.category) &&
        Object.hasOwn(CATEGORIES, v.category) &&
        isStr(v.due) &&
        isNum(v.progress) &&
        Array.isArray(v.steps) &&
        v.steps.every((s) => isObj(s) && isStr(s.id) && isStr(s.label) && typeof s.done === 'boolean')
      )
    default:
      return false
  }
}

export interface Backup {
  board: Board
  items: Item[]
  images: StoredImage[]
}

/** Lit et vérifie une sauvegarde en entier, sans toucher au tableau actuel. */
export async function readBackup(file: File): Promise<Backup> {
  let data: unknown
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error('Ce fichier n’est pas une sauvegarde lisible.')
  }
  if (!isObj(data) || data.format !== FORMAT) throw new Error('Ce fichier n’est pas une sauvegarde de vision board.')
  if (data.version !== VERSION) throw new Error('Cette sauvegarde vient d’une version plus récente de l’application.')
  const { board, items, images } = data
  if (
    !isObj(board) || !isStr(board.title) || !isNum(board.createdAt) ||
    !Array.isArray(items) || !items.every(isItem) ||
    !Array.isArray(images) ||
    !images.every((i) => isObj(i) && isStr(i.id) && isStr(i.data) && i.data.startsWith('data:image/'))
  ) {
    throw new Error('Cette sauvegarde est incomplète ou abîmée.')
  }
  const blobs = await Promise.all(
    (images as { id: string; data: string }[]).map(async (i) => ({
      id: i.id,
      blob: await (await fetch(i.data)).blob(),
    })),
  )
  const known = new Set(blobs.map((b) => b.id))
  if (items.some((i) => i.type === 'image' && !known.has(i.imageId))) {
    throw new Error('Il manque des images dans cette sauvegarde.')
  }
  return {
    board: { id: BOARD_ID, title: board.title, createdAt: board.createdAt },
    items: items.map((i) => ({ ...i, boardId: BOARD_ID })),
    images: blobs,
  }
}

/** Remplace tout le tableau ; en cas d'échec, la transaction laisse l'ancien intact. */
export async function restoreBackup({ board, items, images }: Backup) {
  await db.transaction('rw', db.boards, db.items, db.images, async () => {
    await Promise.all([db.boards.clear(), db.items.clear(), db.images.clear()])
    await db.boards.put(board)
    await db.items.bulkPut(items)
    await db.images.bulkPut(images)
  })
  clearImageUrls()
}
