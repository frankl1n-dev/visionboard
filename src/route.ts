import { useSyncExternalStore } from 'react'

const PREFIX = '#/item/'

/** Identifiant de l'élément dont la page est ouverte, lu dans l'adresse. */
export const openPageId = () => (location.hash.startsWith(PREFIX) ? location.hash.slice(PREFIX.length) : null)

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('popstate', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('popstate', listener)
  }
}

export const useOpenPageId = () => useSyncExternalStore(subscribe, openPageId)

export function openPage(id: string) {
  history.pushState({ fromBoard: true }, '', PREFIX + id)
  listeners.forEach((l) => l())
}

/** Revient au tableau, sans laisser la page derrière soi dans l'historique du navigateur. */
export function closePage() {
  if (history.state?.fromBoard) {
    history.back()
    return
  }
  history.replaceState(null, '', location.pathname + location.search)
  listeners.forEach((l) => l())
}
