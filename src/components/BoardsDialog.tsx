import { useEffect, useRef, useState } from 'react'
import { db } from '../db'
import { useStore } from '../store'

interface Row {
  id: string
  title: string
  count: number
}

async function readRows(): Promise<Row[]> {
  const boards = await db.boards.orderBy('createdAt').toArray()
  return Promise.all(
    boards.map(async ({ id, title }) => ({ id, title, count: await db.items.where('boardId').equals(id).count() })),
  )
}

export function BoardsDialog({ onClose }: { onClose: () => void }) {
  const currentId = useStore((s) => s.board?.id)
  const { load, createBoard, deleteBoard, notify } = useStore.getState()
  const ref = useRef<HTMLDialogElement>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [confirming, setConfirming] = useState<string | null>(null)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    readRows().then(setRows, console.error)
    return () => dialog?.close()
  }, [])

  async function run(action: () => Promise<void>, close: boolean) {
    try {
      await action()
      if (close) onClose()
      else setRows(await readRows())
    } catch (error) {
      console.error(error)
      onClose()
      notify({ message: 'L’opération a échoué. Tes tableaux sont intacts.' })
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="boards-title"
      className="m-auto w-full max-w-lg rounded-lg p-6 shadow-xl backdrop:bg-ink/40"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <h2 id="boards-title" className="text-lg font-semibold">Mes tableaux</h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {rows.map((row) => {
          const title = row.title || 'Sans titre'
          return (
            <li key={row.id} className="flex items-center gap-2 py-2 text-sm">
              {confirming === row.id ? (
                <>
                  <p className="flex-1">
                    Supprimer « {title} » et ses {row.count} élément(s) ? Tu ne pourras pas l’annuler.
                  </p>
                  <button className="btn" onClick={() => setConfirming(null)}>Garder</button>
                  <button
                    className="btn border-red-700 text-red-700"
                    onClick={() => {
                      setConfirming(null)
                      void run(() => deleteBoard(row.id), false)
                    }}
                  >
                    Supprimer définitivement
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="min-w-0 flex-1 rounded-md px-2 py-1.5 text-left hover:bg-paper"
                    aria-current={row.id === currentId}
                    onClick={() => run(() => load(row.id), true)}
                  >
                    <span className="block truncate text-base font-semibold">{title}</span>
                    <span className="text-muted">
                      {row.count} élément(s){row.id === currentId && ', ouvert'}
                    </span>
                  </button>
                  <button className="btn" aria-label={`Supprimer ${title}`} onClick={() => setConfirming(row.id)}>
                    Supprimer
                  </button>
                </>
              )}
            </li>
          )
        })}
      </ul>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn" onClick={onClose}>Fermer</button>
        <button className="btn btn-primary" onClick={() => run(createBoard, true)}>Nouveau tableau</button>
      </div>
    </dialog>
  )
}
