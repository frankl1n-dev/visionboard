import { useCallback, useEffect, useRef } from 'react'
import { Canvas } from './components/Canvas'
import { GoalEditor } from './components/GoalEditor'
import { QuoteEditor } from './components/QuoteEditor'
import { Toolbar } from './components/Toolbar'
import { addImages } from './images'
import { useStore } from './store'
import { BACKGROUNDS, TEXT_COLORS } from './types'

/** Champs où Ctrl+Z, Suppr et Ctrl+V agissent sur le texte saisi. */
const isTextField = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest('textarea, dialog, input:not([type=checkbox], [type=range], [type=file])') !== null

/** Champs qui utilisent eux-mêmes les flèches et Échap. */
const isTyping = (target: EventTarget | null) =>
  target instanceof Element && target.closest('input, textarea, select, dialog') !== null

export default function App() {
  const boardId = useStore((s) => s.board?.id)
  const empty = useStore((s) => s.items.length === 0)
  const dark = useStore((s) => BACKGROUNDS[s.board?.background ?? 'pointille'].dark)
  const presenting = useStore((s) => s.presenting)
  const loadError = useStore((s) => s.loadError)
  const notice = useStore((s) => s.notice)
  const editing = useStore((s) => s.items.find((i) => i.id === s.editingId))
  const scrollRef = useRef<HTMLDivElement>(null)

  const center = useCallback(() => {
    const el = scrollRef.current
    if (!el) return { x: 400, y: 300 }
    return {
      x: Math.round(el.scrollLeft + el.clientWidth / 2),
      y: Math.round(el.scrollTop + el.clientHeight / 2),
    }
  }, [])

  useEffect(() => {
    void useStore.getState().load()
    // Demande au navigateur de ne pas purger les données quand le disque se remplit.
    void navigator.storage?.persist?.()
  }, [])

  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) useStore.getState().present(false)
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  async function onPresent() {
    const { present, notify } = useStore.getState()
    present(true)
    try {
      await document.documentElement.requestFullscreen()
    } catch {
      // Plein écran refusé : la présentation occupe la fenêtre.
      notify({ message: 'Appuie sur Échap pour revenir à l’édition.' })
    }
  }

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => useStore.getState().notify(null), 8000)
    return () => clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (useStore.getState().presenting) {
        if (e.key !== 'Escape') return
        useStore.getState().present(false)
        if (document.fullscreenElement) void document.exitFullscreen()
        return
      }
      const key = e.key.toLowerCase()
      const mod = e.ctrlKey || e.metaKey
      if (mod && (key === 'z' || key === 'y')) {
        if (isTextField(e.target)) return
        e.preventDefault()
        if (key === 'y' || e.shiftKey) useStore.getState().redo()
        else useStore.getState().undo()
        return
      }
      const { selectedId, items, remove, duplicate, select, update } = useStore.getState()
      const item = items.find((i) => i.id === selectedId)
      if (!item || isTextField(e.target)) return
      const step = e.shiftKey ? 20 : 2
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      }
      if (e.key === 'Delete' || e.key === 'Backspace') remove(item.id)
      else if (key === 'd' && mod) duplicate(item.id)
      else if (isTyping(e.target)) return
      else if (e.key === 'Escape') select(null)
      else if (moves[e.key]) update(item.id, { x: item.x + moves[e.key][0], y: item.y + moves[e.key][1] }, 'nudge')
      else return
      e.preventDefault()
    }

    function onPaste(e: ClipboardEvent) {
      if (useStore.getState().presenting || isTextField(e.target) || !e.clipboardData) return
      const files = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/'))
      const text = e.clipboardData.getData('text/plain').trim()
      const { x, y } = center()
      if (files.length > 0) void addImages(files, { x, y })
      else if (text) {
        useStore.getState().add({
          type: 'text', text, fontSize: 32, font: 'serif', color: TEXT_COLORS[0].value,
          x: x - 160, y: y - 20, width: 320, height: 40, rotation: 0,
        })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('paste', onPaste)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('paste', onPaste)
    }
  }, [center])

  if (loadError) {
    return (
      <main className="grid h-full place-items-center p-6 text-center">
        <div className="max-w-md">
          <h1 className="text-lg font-semibold">Le tableau n’a pas pu s’ouvrir</h1>
          <p className="mt-2 text-muted">
            Le navigateur bloque peut-être le stockage local, par exemple en navigation privée. Détail : {loadError}
          </p>
        </div>
      </main>
    )
  }
  if (!boardId) return null

  return (
    <div className="flex h-full flex-col">
      {!presenting && <Toolbar center={center} onPresent={onPresent} />}
      <main className="relative flex min-h-0 flex-1">
        <Canvas key={boardId} scrollRef={scrollRef} />
        {editing?.type === 'goal' && <GoalEditor key={editing.id} goal={editing} />}
        {editing?.type === 'quote' && <QuoteEditor key={editing.id} quote={editing} />}
        {empty && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center">
            <p className={`max-w-sm font-serif text-3xl leading-snug ${dark ? 'text-white' : 'text-ink'}`}>
              Dépose ici une première image de ce que tu veux vivre.
            </p>
          </div>
        )}
      </main>
      {notice && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-10 flex max-w-lg -translate-x-1/2 items-center gap-4 rounded-md bg-ink px-4 py-3 text-sm text-white shadow-lg ring-1 ring-white/30"
        >
          <span>{notice.message}</span>
          {notice.undo && (
            <button className="font-semibold underline underline-offset-2" onClick={notice.undo}>
              Annuler la suppression
            </button>
          )}
        </div>
      )}
    </div>
  )
}
