import { useLocation } from './lib/router'
import { GamePage } from './pages/game-page'
import { Lobby } from './pages/lobby'

/**
 * Two routes is not enough to justify a router library:
 *   /            home, creates a game
 *   /g/:id?p=…   one player's view of a game
 */
export function App() {
  const { pathname, params } = useLocation()
  const gameMatch = pathname.match(/^\/g\/([^/]+)$/)
  if (gameMatch) {
    return <GamePage id={gameMatch[1]} token={params.get('p') ?? ''} />
  }
  return <Lobby />
}
