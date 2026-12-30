import type { Geometry } from './types'

/** Relit la géométrie appliquée au DOM pendant le geste. */
export function readGeometry(el: HTMLElement | SVGElement): Partial<Geometry> {
  const move = /translate\((-?[\d.e-]+)px, (-?[\d.e-]+)px\)/.exec(el.style.transform)
  const turn = /rotate\((-?[\d.e-]+)deg\)/.exec(el.style.transform)
  return {
    ...(move && { x: Math.round(Number(move[1])), y: Math.round(Number(move[2])) }),
    ...(turn && { rotation: Math.round(Number(turn[1]) * 10) / 10 }),
  }
}

/** Cadre tous les éléments dans la fenêtre, rotation comprise. */
export function fitToContent(surface: HTMLElement, viewport: HTMLElement): string {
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
