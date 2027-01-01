import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { exportBackup, importBackup, readBackup } from '../backup'
import { download } from '../download'
import { addImages } from '../images'
import { renderPng } from '../png'
import { openPage } from '../route'
import { useStore } from '../store'
import {
  BACKGROUNDS,
  FASTENERS,
  FONTS,
  FRAMES,
  TEXT_COLORS,
  displayColor,
  reframe,
  type Background,
  type Fastener,
  type Font,
  type Frame,
} from '../types'
import { BoardsDialog } from './BoardsDialog'

function Select<K extends string>(props: {
  label: string
  value: K
  options: Record<K, string>
  onChange: (value: K) => void
}) {
  return (
    <label className="flex items-center gap-2">
      {props.label}
      <select className="field w-auto" value={props.value} onChange={(e) => props.onChange(e.target.value as K)}>
        {Object.entries<string>(props.options).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </label>
  )
}

const FONT_LABELS = Object.fromEntries(Object.entries(FONTS).map(([key, { label }]) => [key, label])) as Record<Font, string>

interface Props {
  center: () => { x: number; y: number }
  onPresent: () => void
}

export function Toolbar({ center, onPresent }: Props) {
  const title = useStore((s) => s.board?.title ?? '')
  const background = useStore((s) => s.board?.background ?? 'pointille')
  const selected = useStore((s) => s.items.find((i) => i.id === s.selectedId))
  const { updateBoard, add, update, remove, duplicate, restack, edit, select, notify, load, undo, redo } = useStore.getState()
  const imageInput = useRef<HTMLInputElement>(null)
  const backupInput = useRef<HTMLInputElement>(null)
  const canUndo = useStore((s) => s.past.length > 0)
  const canRedo = useStore((s) => s.future.length > 0)
  const empty = useStore((s) => s.items.length === 0)
  const [rendering, setRendering] = useState(false)
  const [boardsOpen, setBoardsOpen] = useState(false)

  function addText() {
    const { x, y } = center()
    add({ type: 'text', text: '', fontSize: 32, font: 'serif', color: TEXT_COLORS[0].value, x: x - 160, y: y - 20, width: 320, height: 40, rotation: 0 }, true)
  }

  function addGoal() {
    const { x, y } = center()
    add(
      { type: 'goal', title: '', category: 'autre', due: '', progress: 0, steps: [], fastener: 'none', x: x - 150, y: y - 80, width: 300, height: 160, rotation: 0 },
      true,
    )
  }

  function addQuote() {
    const { x, y } = center()
    add({ type: 'quote', custom: '', fontSize: 28, font: 'serif', color: TEXT_COLORS[0].value, x: x - 190, y: y - 50, width: 380, height: 100, rotation: 0 })
  }

  async function onExport() {
    try {
      download(await exportBackup(), 'json')
    } catch (error) {
      console.error(error)
      notify({ message: 'La sauvegarde n’a pas pu être créée.' })
    }
  }

  async function onExportPng() {
    // Referme l'édition en cours pour que la copie montre le texte final.
    flushSync(() => {
      select(null)
      edit(null)
      setRendering(true)
    })
    try {
      download(await renderPng(BACKGROUNDS[background].className), 'png')
    } catch (error) {
      console.error(error)
      notify({ message: 'L’image n’a pas pu être créée.' })
    }
    setRendering(false)
  }

  async function onBackupChosen(file: File) {
    try {
      const backup = await readBackup(file)
      await load(await importBackup(backup))
      notify({
        message:
          backup.boards.length === 1
            ? 'Sauvegarde importée dans un tableau à part.'
            : `${backup.boards.length} tableaux importés. Retrouve-les dans « Tableaux ».`,
      })
    } catch (error) {
      console.warn(error)
      notify({ message: error instanceof Error && error.name === 'Error' ? error.message : 'L’import a échoué. Tes tableaux sont intacts.' })
    }
  }

  return (
    <header className="border-b border-line bg-white">
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
        <input
          aria-label="Titre du tableau"
          className="min-w-32 flex-1 rounded-md px-2 py-1 text-lg font-semibold hover:bg-paper"
          value={title}
          onChange={(e) => updateBoard({ title: e.target.value }, 'title')}
        />
        <button className="btn" onClick={() => setBoardsOpen(true)}>Tableaux</button>
        <span className="mx-1 h-6 w-px bg-line" />
        <button className="btn" title="Ctrl+Z" disabled={!canUndo} onClick={undo}>Annuler</button>
        <button className="btn" title="Ctrl+Maj+Z" disabled={!canRedo} onClick={redo}>Rétablir</button>
        <span className="mx-1 h-6 w-px bg-line" />
        <span className="text-sm text-muted">Ajouter</span>
        <button className="btn btn-primary" aria-label="Ajouter une image" onClick={() => imageInput.current?.click()}>Image</button>
        <button className="btn" aria-label="Ajouter un texte" onClick={addText}>Texte</button>
        <button className="btn" aria-label="Ajouter un objectif" onClick={addGoal}>Objectif</button>
        <button className="btn" aria-label="Ajouter une citation du jour" onClick={addQuote}>Citation du jour</button>
        <span className="mx-1 h-6 w-px bg-line" />
        <button className="btn" onClick={onPresent}>Plein écran</button>
        <button className="btn" disabled={empty || rendering} onClick={onExportPng}>
          {rendering ? 'Création…' : 'Image PNG'}
        </button>
        <button className="btn" onClick={onExport}>Exporter</button>
        <button className="btn" onClick={() => backupInput.current?.click()}>Importer</button>
      </div>

      <div className="flex min-h-12 flex-wrap items-center gap-2 border-t border-line px-4 py-1.5 text-sm">
        {!selected && (
          <>
            <span id="fond">Fond</span>
            <div role="group" aria-labelledby="fond" className="flex gap-2">
              {Object.entries(BACKGROUNDS).map(([key, { label, className }]) => (
                <button
                  key={key}
                  title={label}
                  aria-label={label}
                  aria-pressed={background === key}
                  className={`h-7 w-10 rounded-md ring-1 ring-muted/50 aria-pressed:ring-2 aria-pressed:ring-accent aria-pressed:ring-offset-2 ${className}`}
                  onClick={() => updateBoard({ background: key as Background })}
                />
              ))}
            </div>
            <p className="ml-3 text-muted">Clique sur un élément pour changer son style.</p>
          </>
        )}
        {(selected?.type === 'text' || selected?.type === 'quote') && (
          <>
            <Select
              label="Police"
              value={selected.font}
              options={FONT_LABELS}
              onChange={(font) => update(selected.id, { font })}
            />
            <label className="flex items-center gap-2">
              Taille
              <input
                type="range"
                min={14}
                max={120}
                className="accent-accent"
                value={selected.fontSize}
                onChange={(e) => update(selected.id, { fontSize: Number(e.target.value) }, 'fontSize')}
              />
            </label>
            {TEXT_COLORS.map(({ value, label }) => (
              <button
                key={value}
                title={label}
                aria-label={label}
                aria-pressed={selected.color === value}
                className="size-6 rounded-full border-2 border-white ring-1 ring-line aria-pressed:ring-2 aria-pressed:ring-ink"
                style={{ background: displayColor(value, BACKGROUNDS[background].dark) }}
                onClick={() => update(selected.id, { color: value })}
              />
            ))}
          </>
        )}
        {selected?.type === 'image' && (
          <>
            <Select<Frame>
              label="Cadre"
              value={selected.frame}
              options={FRAMES}
              onChange={(frame) => update(selected.id, reframe(selected, frame))}
            />
            {selected.frame === 'polaroid' && (
              <input
                aria-label="Légende"
                placeholder="Légende"
                className="field w-44"
                value={selected.caption}
                onChange={(e) => update(selected.id, { caption: e.target.value }, 'caption')}
              />
            )}
          </>
        )}
        {(selected?.type === 'image' || selected?.type === 'goal') && (
          <Select<Fastener>
            label="Fixation"
            value={selected.fastener}
            options={FASTENERS}
            onChange={(fastener) => update(selected.id, { fastener })}
          />
        )}
        {selected && (
          <>
            <button className="btn" onClick={() => openPage(selected.id)}>Ouvrir la page</button>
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

      {boardsOpen && <BoardsDialog onClose={() => setBoardsOpen(false)} />}
    </header>
  )
}
