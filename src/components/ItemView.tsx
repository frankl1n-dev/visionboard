import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { imageUrl } from '../db'
import { useStore } from '../store'
import type { ImageItem, Item, TextItem } from '../types'
import { GoalCard } from './GoalCard'

interface Props {
  item: Item
  editing: boolean
  onPress: (id: string, event: React.MouseEvent) => void
}

export function ItemView({ item, editing, onPress }: Props) {
  const edit = useStore((s) => s.edit)
  return (
    <div
      data-item={item.id}
      className={`absolute top-0 left-0 select-none ${editing && item.type === 'text' ? '' : 'cursor-grab active:cursor-grabbing'}`}
      style={{
        width: item.width,
        height: item.type === 'image' ? item.height : 'auto',
        zIndex: item.zIndex,
        transform: `translate(${item.x}px, ${item.y}px) rotate(${item.rotation}deg)`,
      }}
      onMouseDown={(e) => onPress(item.id, e)}
      onDoubleClick={() => item.type !== 'image' && edit(item.id)}
    >
      {item.type === 'image' && <ImageContent item={item} />}
      {item.type === 'text' && <TextContent item={item} editing={editing} />}
      {item.type === 'goal' && <GoalCard goal={item} />}
    </div>
  )
}

function ImageContent({ item }: { item: ImageItem }) {
  const [url, setUrl] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    let active = true
    imageUrl(item.imageId).then(
      (u) => active && setUrl(u),
      () => active && setUrl(null),
    )
    return () => {
      active = false
    }
  }, [item.imageId])

  if (url === null) {
    return (
      <div className="grid h-full place-items-center rounded-sm border border-dashed border-muted p-2 text-center text-sm text-muted">
        Image introuvable
      </div>
    )
  }
  return url ? (
    <img src={url} alt={item.alt} draggable={false} className="size-full rounded-sm object-cover shadow-md" />
  ) : null
}

function TextContent({ item, editing }: { item: TextItem; editing: boolean }) {
  const style = { fontSize: item.fontSize, color: item.color, lineHeight: 1.25 }
  if (editing) return <TextEditor item={item} style={style} />
  return (
    <p className={`font-serif break-words whitespace-pre-wrap ${item.text ? '' : 'opacity-50'}`} style={style}>
      {item.text || 'Double-clique pour écrire'}
    </p>
  )
}

function TextEditor({ item, style }: { item: TextItem; style: React.CSSProperties }) {
  const { update, edit } = useStore.getState()
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [item.text, item.fontSize, item.width])

  useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])

  return (
    <textarea
      ref={ref}
      aria-label="Texte"
      rows={1}
      value={item.text}
      placeholder="Écris ici"
      className="block w-full resize-none overflow-hidden font-serif outline-none"
      style={style}
      onChange={(e) => update(item.id, { text: e.target.value })}
      onKeyDown={(e) => e.key === 'Escape' && edit(null)}
    />
  )
}
