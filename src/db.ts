import Dexie, { type EntityTable } from 'dexie'
import type { Board, Item, StoredImage } from './types'

/** Tableau créé au premier lancement. */
export const FIRST_BOARD_ID = 'principal'

export const db = new Dexie('visionboard') as Dexie & {
  boards: EntityTable<Board, 'id'>
  items: EntityTable<Item, 'id'>
  images: EntityTable<StoredImage, 'id'>
}

db.version(2).stores({
  boards: 'id, createdAt',
})

db.version(1).stores({
  boards: 'id',
  items: 'id, boardId',
  images: 'id',
})

/** Supprime les images qu'aucun élément n'utilise plus. */
export async function removeOrphanImages() {
  await db.transaction('rw', db.items, db.images, async () => {
    const used = new Set<string>()
    await db.items.each((item) => {
      if (item.type === 'image') used.add(item.imageId)
    })
    const ids = await db.images.toCollection().primaryKeys()
    await db.images.bulkDelete(ids.filter((id) => !used.has(id)))
  })
}

const urls = new Map<string, Promise<string | null>>()

/** URL affichable d'une image stockée, mise en cache pour la durée de la page. */
export function imageUrl(id: string): Promise<string | null> {
  let url = urls.get(id)
  if (!url) {
    url = db.images.get(id).then((image) => (image ? URL.createObjectURL(image.blob) : null))
    urls.set(id, url)
  }
  return url
}
