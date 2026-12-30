import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Moveable from 'react-moveable'
import { addImages } from '../images'
import { useStore } from '../store'
import { BACKGROUNDS, SURFACE, type Geometry } from '../types'
import { ItemView } from './ItemView'

const INTERACTIVE = 'input, textarea, button, label'

/** Relit la géométrie appliquée au DOM pendant le geste. */
function readGeometry(el: HTMLElement | SVGElement): Partial<Geometry> {
  const move = /translate\((-?[\d.e-]+)px, (-?[\d.e-]+)px\)/.exec(el.style.transform)
  const turn = /rotate\((-?[\d.e-]+)deg\)/.exec(el.style.transform)
  return {
    ...(move && { x: Math.round(Number(move[1])), y: Math.round(Number(move[2])) }),
    ...(turn && { rotation: Math.round(Number(turn[1]) * 10) / 10 }),
  }
}

/** Cadre tous les éléments dans la fenêtre, rotation comprise. */
function fitToContent(surface: HTMLElement, viewport: HTMLElement): string {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const el of surface.querySelectorAll<HTMLElement>('[data-item]')) {
    const { x = 0, y = 0, rotation = 0 } = readGeometry(el)
    const [w, h] = [el.offsetWidth, el.offsetHeight]
    const angle = (rotation * Math.PI) / 180
    const halfW = (Math.abs(w * Math.cos(angle)) + Math.abs(h * Math.sin(angle))) / 2
    const halfH = (Math.abs(w * Math.sin(angle)) + Math.abs(h * Math.cos(angle))) / 2
    left = Math.min(left, x + w / 2 - halfW)
    right = Math.max(right, x + w / 2 + halfW)
    top = Math.min(top, y + h / 2 - halfH)
    bottom = Math.max(bottom, y + h / 2 + halfH)
  }
  if (left === Infinity) return 'none'
  const margin = 48
  const scale = Math.min(
    2,
    (viewport.clientWidth - margin * 2) / (right - left),
    (viewport.clientHeight - margin * 2) / (bottom - top),
  )
  const dx = viewport.clientWidth / 2 - ((left + right) / 2) * scale
  const dy = viewport.clientHeight / 2 - ((top + bottom) / 2) * scale
  return `translate(${dx}px, ${dy}px) scale(${scale})`
}

export function Canvas({ scrollRef }: { scrollRef: React.RefObject<HTMLDivElement | null> }) {
  const items = useStore((s) => s.items)
  const selectedId = useStore((s) => s.selectedId)
  const editingId = useStore((s) => s.editingId)
  const presenting = useStore((s) => s.presenting)
  const background = useStore((s) => BACKGROUNDS[s.board?.background ?? 'pointille'].className)
  const { select, update } = useStore.getState()
  const surfaceRef = useRef<HTMLDivElement>(null)
  const moveableRef = useRef<Moveable>(null)
  const [target, setTarget] = useState<HTMLElement | null>(null)
  const [fit, setFit] = useState('none')
  const savedScroll = useRef<{ left: number; top: number } | null>(null)
  const [dropping, setDropping] = useState(false)
  const selected = items.find((i) => i.id === selectedId)
  const editingText = selected?.type === 'text' && editingId === selected.id

  useEffect(() => {
    setTarget(selectedId ? (surfaceRef.current?.querySelector<HTMLElement>(`[data-item="${selectedId}"]`) ?? null) : null)
  }, [selectedId])

  useEffect(() => {
    moveableRef.current?.updateRect()
  }, [selected])

  useLayoutEffect(() => {
    const viewport = scrollRef.current
    const surface = surfaceRef.current
    if (!viewport || !surface) return
    if (!presenting) {
      if (savedScroll.current) viewport.scrollTo(savedScroll.current)
      savedScroll.current = null
      return
    }
    savedScroll.current ??= { left: viewport.scrollLeft, top: viewport.scrollTop }
    viewport.scrollTo(0, 0)
    const refit = () => setFit(fitToContent(surface, viewport))
    refit()
    const observer = new ResizeObserver(refit)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [presenting, scrollRef])

  const onPress = useCallback((id: string, event: React.MouseEvent) => {
    event.stopPropagation()
    if (event.button !== 0 || useStore.getState().selectedId === id) return
    const el = event.currentTarget as HTMLElement
    flushSync(() => {
      useStore.getState().select(id)
      setTarget(el)
    })
    // Permet de saisir et déplacer un élément en un seul geste.
    if (!(event.target as Element).closest(INTERACTIVE)) moveableRef.current?.dragStart(event.nativeEvent)
  }, [])

  function commit(el: HTMLElement | SVGElement, size: Partial<Geometry> = {}) {
    if (selectedId) update(selectedId, { ...readGeometry(el), ...size })
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    setDropping(false)
    if (presenting) return
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'))
    if (files.length === 0) {
      useStore.getState().notify({ message: 'Dépose un fichier image enregistré sur ton ordinateur.' })
      return
    }
    const rect = surfaceRef.current!.getBoundingClientRect()
    void addImages(files, { x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  return (
    <div
      ref={scrollRef}
      className={`relative min-w-0 flex-1 ${background} ${presenting ? 'overflow-hidden' : 'overflow-auto'}`}
      onDragOver={(e) => {
        e.preventDefault()
        setDropping(!presenting)
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setDropping(false)}
      onDrop={onDrop}
    >
      <div
        ref={surfaceRef}
        data-surface
        inert={presenting}
        className={`surface relative isolate ${presenting ? 'origin-top-left' : `overflow-hidden ${background}`} ${dropping ? 'outline-4 -outline-offset-4 outline-accent' : ''}`}
        style={{ ...SURFACE, transform: presenting ? fit : undefined }}
        onMouseDown={(e) => e.target === e.currentTarget && select(null)}
      >
        {items.map((item) => (
          <ItemView key={item.id} item={item} editing={item.id === editingId} onPress={onPress} />
        ))}
        {target && selected && (
          <Moveable
            ref={moveableRef}
            target={target}
            useResizeObserver
            origin={false}
            draggable={!editingText}
            resizable
            rotatable
            throttleRotate={1}
            keepRatio={selected.type === 'image'}
            renderDirections={selected.type === 'image' ? ['nw', 'ne', 'sw', 'se'] : ['w', 'e']}
            onDragStart={(e) => {
              if ((e.inputEvent.target as Element).closest(INTERACTIVE)) return false
            }}
            onDrag={(e) => {
              e.target.style.transform = e.transform
            }}
            onDragEnd={(e) => e.isDrag && commit(e.target)}
            onResizeStart={(e) => e.setMin(selected.type === 'image' ? [40, 40] : [120, 0])}
            onResize={(e) => {
              e.target.style.width = `${e.width}px`
              if (selected.type === 'image') e.target.style.height = `${e.height}px`
              e.target.style.transform = e.drag.transform
            }}
            onResizeEnd={(e) =>
              e.isDrag && commit(e.target, { width: target.offsetWidth, height: target.offsetHeight })
            }
            onRotate={(e) => {
              e.target.style.transform = e.drag.transform
            }}
            onRotateEnd={(e) => e.isDrag && commit(e.target)}
          />
        )}
      </div>
    </div>
  )
}
