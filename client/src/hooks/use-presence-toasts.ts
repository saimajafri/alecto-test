import type { GameResponse, PublicPlayer } from '@battleships/shared/api'
import { useEffect, useRef, useState } from 'react'
import type { ToastMessage } from '../components/toast'
import { playerName } from '../lib/format'

const TOAST_MS = 4000

/** For the host in the lobby: a toast whenever someone arrives or leaves. */
export function usePresenceToasts(view: GameResponse | null): ToastMessage[] {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const previous = useRef<PublicPlayer[] | null>(null)
  const nextId = useRef(0)

  useEffect(() => {
    if (!view) return
    const before = previous.current
    previous.current = view.players
    if (!before || !view.isHost || view.phase !== 'waiting') return

    const texts: string[] = []
    for (const now of view.players) {
      const was = before.find((p) => p.index === now.index)
      if (!was || now.index === view.you) continue
      const here = (p: PublicPlayer) => p.joined && p.online
      if (here(was) && !here(now))
        texts.push(`${playerName(now.index)} left 👋`)
      if (!here(was) && here(now))
        texts.push(`${playerName(now.index)} joined 🎉`)
    }
    for (const text of texts) {
      const id = nextId.current++
      setToasts((all) => [...all, { id, text }])
      window.setTimeout(
        () => setToasts((all) => all.filter((t) => t.id !== id)),
        TOAST_MS,
      )
    }
  }, [view])

  return toasts
}
