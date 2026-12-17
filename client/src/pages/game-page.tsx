import { Toasts } from '../components/toast'
import { useGame } from '../hooks/use-game'
import { usePresenceToasts } from '../hooks/use-presence-toasts'
import { playerName } from '../lib/format'
import { PlacementScreen } from './screens/placement'
import { PlayScreen } from './screens/play'
import { PostGameScreen } from './screens/post-game'
import { WaitingScreen } from './screens/waiting'

export function GamePage({ id, token }: { id: string; token: string }) {
  const { view, error, busy, place, fire, start } = useGame(id, token)
  const toasts = usePresenceToasts(view)

  if (view === null) {
    return (
      <main className="p-6 text-center text-xl text-sky-900">
        {error ? <p className="text-rose-700">{error}</p> : <p>Loading…</p>}
      </main>
    )
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-4 p-4">
      <header className="flex items-baseline justify-between">
        <h1 className="text-2xl font-extrabold text-sky-900">
          🚢 Battleships{' '}
          <span className="text-lg font-bold text-sky-700">
            · You are {playerName(view.you)}
          </span>
        </h1>
      </header>

      <Toasts toasts={toasts} />

      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-rose-100 px-3 py-2 text-rose-800"
        >
          {error}
        </p>
      )}

      {view.phase === 'waiting' && (
        <WaitingScreen view={view} busy={busy} onStart={start} />
      )}
      {view.phase === 'placing' && (
        <PlacementScreen view={view} busy={busy} onReady={place} />
      )}
      {view.phase === 'playing' && (
        <PlayScreen view={view} busy={busy} onFire={fire} />
      )}
      {view.phase === 'finished' && <PostGameScreen view={view} />}
    </main>
  )
}
