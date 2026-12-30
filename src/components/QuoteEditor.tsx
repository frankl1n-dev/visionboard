import { useStore } from '../store'
import type { QuoteItem } from '../types'

export function QuoteEditor({ quote }: { quote: QuoteItem }) {
  const { update, edit } = useStore.getState()
  return (
    <aside
      aria-label="Modifier la citation"
      className="flex w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l border-line bg-white p-5"
      onKeyDown={(e) => e.key === 'Escape' && edit(null)}
    >
      <label className="block space-y-1 text-sm font-medium">
        <span>Mes phrases</span>
        <textarea
          autoFocus
          rows={10}
          className="field font-normal"
          placeholder="Un pas après l’autre — Moi"
          value={quote.custom}
          onChange={(e) => update(quote.id, { custom: e.target.value }, 'custom')}
        />
      </label>
      <p className="text-sm text-muted">
        Écris une phrase par ligne ; une nouvelle s’affiche chaque jour. Pour indiquer un auteur, termine par « — » et
        son nom. Si tu laisses vide, les citations viennent de la liste intégrée.
      </p>
      <button className="btn btn-primary justify-center" onClick={() => edit(null)}>
        Fermer
      </button>
    </aside>
  )
}
