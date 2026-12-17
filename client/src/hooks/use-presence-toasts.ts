import type { GameResponse, PublicPlayer } from '@battleships/shared/api'
import { useEffect, useRef, useState } from 'react'
import type { ToastMessage } from '../components/toast'
import { playerName } from '../lib/format'

const TOAST_MS = 4000

/**
 * Toasts for things that happen around you: the host hears when someone
 * arrives or leaves the lobby, and everyone hears when a turn is skipped
 * because that player left.
 */
export function usePresenceToasts(view: GameResponse | null): ToastMessage[] {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const previous = useRef<PublicPlayer[] | null>(null)
  const seenSkip = useRef<number | null>(null)
  const nextId = useRef(0)

  useEffect(() => {
    if (!view) return
    const before = previous.current
    previous.current = view.players
    const texts: string[] = []

    // Turns skipped for someone who left; the first view only sets the baseline.
    const latest = view.skips.at(-1)?.turn ?? -1
    if (seenSkip.current !== null) {
      const fresh = view.skips.filter((s) => s.turn > (seenSkip.current ?? -1))
      for (const [i, skip] of fresh.entries()) {
        const line = `${playerName(skip.player)} left, so we skipped their turn 👋`
        texts.push(
          i === fresh.length - 1
            ? `${line} ${playerName(view.turnPlayer)} is up!`
            : line,
        )
      }
    }
    seenSkip.current = latest

    if (before && view.isHost && view.phase === 'waiting') {
      for (const now of view.players) {
        const was = before.find((p) => p.index === now.index)
        if (!was || now.index === view.you) continue
        const here = (p: PublicPlayer) => p.joined && p.online
        if (here(was) && !here(now))
          texts.push(`${playerName(now.index)} left 👋`)
        if (!here(was) && here(now))
          texts.push(`${playerName(now.index)} joined 🎉`)
      }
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
