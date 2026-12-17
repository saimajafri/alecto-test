import { useState } from 'react'
import { Button, Panel } from '../components/ui'
import { api } from '../lib/api'
import { navigate } from '../lib/router'

export function Lobby() {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const create = async () => {
    setBusy(true)
    try {
      const game = await api.createGame()
      // The creator is the host: seat 0.
      navigate(game.players[0].path)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create a game')
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-6 text-center">
      <header>
        <h1 className="text-5xl font-extrabold text-sky-900">
          🚢 Battleships!
        </h1>
        <p className="mt-2 text-xl text-sky-800">
          Hide your ships. Find your friends' ships. Be the last one floating!
        </p>
      </header>
      <Panel>
        <p className="mb-4 text-lg text-slate-700">
          2 to 6 players can play. You'll get a link to share with your friends.
        </p>
        <Button onClick={create} disabled={busy}>
          Start a new game 🎉
        </Button>
        {error && <p className="mt-3 text-rose-700">{error}</p>}
      </Panel>
    </main>
  )
}
