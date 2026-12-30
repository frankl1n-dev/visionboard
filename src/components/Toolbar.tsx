import { useRef, useState } from 'react'
import { exportBackup, readBackup, restoreBackup, type Backup } from '../backup'
import { addImages } from '../images'
import { useStore } from '../store'
import { TEXT_COLORS } from '../types'

export function Toolbar({ center }: { center: () => { x: number; y: number } }) {
  const title = useStore((s) => s.board?.title ?? '')
  const selected = useStore((s) => s.items.find((i) => i.id === s.selectedId))
  const { rename, add, update, remove, duplicate, restack, edit, notify, load } = useStore.getState()
  const imageInput = useRef<HTMLInputElement>(null)
  const backupInput = useRef<HTMLInputElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [pending, setPending] = useState<Backup | null>(null)

  function addText() {
    const { x, y } = center()
    add({ type: 'text', text: '', fontSize: 32, color: TEXT_COLORS[0], x: x - 160, y: y - 20, width: 320, height: 40, rotation: 0 }, true)
  }

  function addGoal() {
    const { x, y } = center()
    add(
      { type: 'goal', title: '', category: 'autre', due: '', progress: 0, steps: [], x: x - 150, y: y - 80, width: 300, height: 160, rotation: 0 },
      true,
    )
  }

  async function onExport() {
    try {
      const url = URL.createObjectURL(await exportBackup())
      const link = document.createElement('a')
      link.href = url
      link.download = `visionboard-${new Date().toISOString().slice(0, 10)}.json`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (error) {
      console.error(error)
      notify({ message: 'La sauvegarde n’a pas pu être créée.' })
    }
  }

  async function onBackupChosen(file: File) {
    try {
      setPending(await readBackup(file))
      dialog.current?.showModal()
    } catch (error) {
      notify({ message: error instanceof Error ? error.message : 'Import impossible.' })
    }
  }

  async function onConfirmImport() {
    dialog.current?.close()
    if (!pending) return
    try {
      await restoreBackup(pending)
      await load()
      notify({ message: 'Sauvegarde importée.' })
    } catch (error) {
      console.error(error)
      notify({ message: 'L’import a échoué. Ton tableau actuel est intact.' })
    }
    setPending(null)
  }

  return (
    <header className="border-b border-line bg-white">
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
        <input
          aria-label="Titre du tableau"
          className="min-w-32 flex-1 rounded-md px-2 py-1 text-lg font-semibold hover:bg-paper"
          value={title}
          onChange={(e) => rename(e.target.value)}
        />
        <button className="btn btn-primary" onClick={() => imageInput.current?.click()}>Ajouter une image</button>
        <button className="btn" onClick={addText}>Ajouter un texte</button>
        <button className="btn" onClick={addGoal}>Ajouter un objectif</button>
        <span className="mx-1 h-6 w-px bg-line" />
        <button className="btn" onClick={onExport}>Exporter</button>
        <button className="btn" onClick={() => backupInput.current?.click()}>Importer</button>
      </div>

      <div className="flex min-h-12 flex-wrap items-center gap-2 border-t border-line px-4 py-1.5 text-sm">
        {!selected && (
          <p className="text-muted">Glisse ou colle des images sur le tableau. Clique sur un élément pour le modifier.</p>
        )}
        {selected?.type === 'text' && (
          <>
            <label className="flex items-center gap-2">
              Taille
              <input
                type="range"
                min={14}
                max={120}
                className="accent-accent"
                value={selected.fontSize}
                onChange={(e) => update(selected.id, { fontSize: Number(e.target.value) })}
              />
            </label>
            {TEXT_COLORS.map((color, index) => (
              <button
                key={color}
                aria-label={`Couleur ${index + 1}`}
                aria-pressed={selected.color === color}
                className="size-6 rounded-full border-2 border-white ring-1 ring-line aria-pressed:ring-2 aria-pressed:ring-ink"
                style={{ background: color }}
                onClick={() => update(selected.id, { color })}
              />
            ))}
          </>
        )}
        {selected && (
          <>
            {selected.type !== 'image' && <button className="btn" onClick={() => edit(selected.id)}>Modifier</button>}
            <button className="btn" onClick={() => restack(selected.id, 'front')}>Premier plan</button>
            <button className="btn" onClick={() => restack(selected.id, 'back')}>Arrière-plan</button>
            <button className="btn" onClick={() => duplicate(selected.id)}>Dupliquer</button>
            <button className="btn" onClick={() => remove(selected.id)}>Supprimer</button>
          </>
        )}
      </div>

      <input
        ref={imageInput}
        type="file"
        accept="image/*"
        multiple
        hidden
        data-testid="image-input"
        onChange={(e) => {
          void addImages([...(e.target.files ?? [])], center())
          e.target.value = ''
        }}
      />
      <input
        ref={backupInput}
        type="file"
        accept=".json,application/json"
        hidden
        data-testid="backup-input"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void onBackupChosen(file)
          e.target.value = ''
        }}
      />

      <dialog ref={dialog} className="m-auto max-w-md rounded-lg p-6 shadow-xl backdrop:bg-ink/40">
        <h2 className="text-lg font-semibold">Remplacer le tableau actuel ?</h2>
        <p className="mt-2 text-sm text-muted">
          La sauvegarde contient {pending?.items.length ?? 0} élément(s). Tout ce qui est sur le tableau actuel sera
          effacé. Exporte-le d’abord si tu veux le garder.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn" onClick={() => dialog.current?.close()}>Annuler</button>
          <button className="btn btn-primary" onClick={onConfirmImport}>Remplacer</button>
        </div>
      </dialog>
    </header>
  )
}
