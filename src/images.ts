import { useEffect, useState } from 'react'
import { db, imageUrl } from './db'
import { useStore } from './store'

function readSize(blob: Blob): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      // Un SVG sans dimensions déclarées peut renvoyer 0.
      resolve({ width: img.naturalWidth || 300, height: img.naturalHeight || 300 })
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      reject(new Error('Image illisible'))
      URL.revokeObjectURL(url)
    }
    img.src = url
  })
}

/** Enregistre des fichiers image et les pose autour du point donné. */
export async function addImages(files: File[], center: { x: number; y: number }) {
  const failed: string[] = []
  let placed = 0
  for (const file of files) {
    try {
      const size = await readSize(file)
      const scale = Math.min(1, 340 / Math.max(size.width, size.height))
      const width = Math.max(40, Math.round(size.width * scale))
      const height = Math.max(40, Math.round(size.height * scale))
      const imageId = crypto.randomUUID()
      await db.images.add({ id: imageId, blob: file })
      const offset = placed++ * 32
      useStore.getState().add({
        type: 'image',
        imageId,
        alt: file.name.replace(/\.[^.]+$/, ''),
        x: Math.round(center.x - width / 2 + offset),
        y: Math.round(center.y - height / 2 + offset),
        width,
        height,
        rotation: 0,
        frame: 'none',
        caption: '',
        fastener: 'none',
      })
    } catch (error) {
      console.error(error)
      failed.push(file.name)
    }
  }
  if (failed.length > 0) {
    useStore.getState().notify({
      message: `Impossible d’ajouter ${failed.join(', ')}. Essaie un fichier JPG, PNG ou WebP.`,
    })
  }
}

/** `undefined` pendant le chargement, `null` si l'image est introuvable. */
export function useImageUrl(imageId: string) {
  const [url, setUrl] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    let active = true
    imageUrl(imageId).then(
      (u) => active && setUrl(u),
      () => active && setUrl(null),
    )
    return () => {
      active = false
    }
  }, [imageId])
  return url
}
