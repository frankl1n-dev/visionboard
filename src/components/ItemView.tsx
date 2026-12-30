import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { imageUrl } from '../db'
import { quoteOfDay, useToday } from '../quotes'
import { useStore } from '../store'
import { BACKGROUNDS, FONTS, displayColor, type ImageItem, type Item, type QuoteItem, type TextItem } from '../types'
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
      {item.type === 'quote' && <QuoteContent item={item} />}
      {item.type === 'goal' && <GoalCard goal={item} />}
      {(item.type === 'image' || item.type === 'goal') && item.fastener !== 'none' && <span className={`fastener-${item.fastener}`} />}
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
  if (!url) return null
  if (item.frame === 'polaroid') {
    // Marges en cqw : elles suivent la largeur pendant le redimensionnement.
    return (
      <figure className="@container size-full">
        <div className="flex size-full flex-col bg-white px-[5cqw] pt-[5cqw] shadow-lg">
          <img src={url} alt={item.alt} draggable={false} className="min-h-0 w-full flex-1 object-cover" />
          <figcaption className="h-[20cqw] shrink-0 truncate text-center font-hand text-[10cqw] leading-[19cqw] text-ink">
            {item.caption}
          </figcaption>
        </div>
      </figure>
    )
  }
  return <img src={url} alt={item.alt} draggable={false} className="size-full rounded-sm object-cover shadow-md" />
}

function useTextStyle(item: TextItem | QuoteItem) {
  const dark = useStore((s) => BACKGROUNDS[s.board?.background ?? 'pointille'].dark)
  return { fontSize: item.fontSize, color: displayColor(item.color, dark), lineHeight: 1.25 }
}

function QuoteContent({ item }: { item: QuoteItem }) {
  const { text, author } = quoteOfDay(useToday(), item.custom)
  return (
    <figure className={`break-words ${FONTS[item.font].className}`} style={useTextStyle(item)}>
      <blockquote>{text}</blockquote>
      {author && <figcaption className="mt-[0.4em] font-sans text-[max(0.5em,13px)]">{author}</figcaption>}
    </figure>
  )
}

function TextContent({ item, editing }: { item: TextItem; editing: boolean }) {
  const style = useTextStyle(item)
  if (editing) return <TextEditor item={item} style={style} />
  return (
    <p className={`${FONTS[item.font].className} break-words whitespace-pre-wrap ${item.text ? '' : 'opacity-50'}`} style={style}>
      {item.text || 'Double-clique pour écrire'}
    </p>
  )
}

function TextEditor({ item, style }: { item: TextItem; style: React.CSSProperties }) {
  const { update, edit } = useStore.getState()
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || CSS.supports('field-sizing', 'content')) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [item.text, item.fontSize, item.font, item.width])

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
      className={`block w-full resize-none overflow-hidden outline-none [field-sizing:content] ${FONTS[item.font].className}`}
      style={style}
      onChange={(e) => update(item.id, { text: e.target.value }, 'text')}
      onKeyDown={(e) => e.key === 'Escape' && edit(null)}
    />
  )
}
