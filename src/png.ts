import { fitToContent } from './geometry'

/** Image du tableau cadrée comme en plein écran, aux proportions de l'écran et en double définition. */
export async function renderPng(backgroundClass: string): Promise<Blob> {
  const surface = document.querySelector<HTMLElement>('[data-surface]')
  if (!surface) throw new Error('Tableau introuvable')
  const { domToBlob } = await import('modern-screenshot')
  await document.fonts.ready

  // On photographie une copie : le tableau affiché ne bouge pas.
  const host = document.createElement('div')
  host.inert = true
  host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;overflow:hidden'
  const page = document.createElement('div')
  page.className = backgroundClass
  page.style.cssText = `position:relative;overflow:hidden;width:${screen.width}px;height:${screen.height}px`
  const copy = document.createElement('div')
  copy.style.cssText = `position:relative;isolation:isolate;transform-origin:0 0;width:${surface.offsetWidth}px;height:${surface.offsetHeight}px`
  copy.append(...[...surface.querySelectorAll('[data-item]')].map((el) => el.cloneNode(true)))
  copy.querySelectorAll('[data-badge]').forEach((el) => el.remove())
  page.append(copy)
  host.append(page)
  document.body.append(host)
  try {
    copy.style.transform = fitToContent(copy, page)
    await Promise.all([...copy.querySelectorAll('img')].map((img) => img.decode()))
    return await domToBlob(page, {
      width: screen.width,
      height: screen.height,
      scale: Math.max(2, devicePixelRatio),
      type: 'image/png',
    })
  } finally {
    host.remove()
  }
}
