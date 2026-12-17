import type {
  GameView,
  OpponentBoard,
  ViewStatus,
} from '@battleships/shared/api'
import { sunkShips } from '@battleships/shared/board'
import type { PlayerIndex } from '@battleships/shared/types'
import { isEliminated, shotsAt } from './game'
import { gameStats } from './stats'
import type { GameState } from './types'

export function viewFor(
  state: GameState,
  you: PlayerIndex,
  now: number,
  online: readonly PlayerIndex[] = state.players.map((_, i) => i),
): GameView {
  const opponents: OpponentBoard[] = state.players.flatMap((p, i) => {
    if (i === you) return []
    const shots = shotsAt(state, i)
    return [
      {
        player: i,
        eliminated: isEliminated(state, i),
        shots,
        sunk: p.fleet ? sunkShips(p.fleet, shots) : [],
      },
    ]
  })

  return {
    id: state.id,
    seriesId: state.seriesId,
    gameNumber: state.gameNumber,
    phase: state.phase,
    status: statusFor(state, you),
    config: state.config,
    you,
    isHost: you === 0,
    yourTurn: state.phase === 'playing' && state.turnPlayer === you,
    turnPlayer: state.turnPlayer,
    players: state.players.map((p, i) => ({
      index: i,
      joined: p.joined,
      online: online.includes(i),
      ready: p.fleet !== null,
      eliminated: isEliminated(state, i),
    })),
    ownBoard: {
      fleet: state.players[you].fleet,
      incoming: shotsAt(state, you),
    },
    opponents,
    lastShot: state.shots.at(-1) ?? null,
    // `?? []` keeps games saved before skips existed working.
    skips: state.skips ?? [],
    turn: state.turn,
    winner: state.winner,
    startedAt: state.startedAt,
    finishedAt: state.finishedAt,
    stats: gameStats(state, now),
  }
}

function statusFor(state: GameState, you: PlayerIndex): ViewStatus {
  switch (state.phase) {
    case 'waiting':
      return 'waiting_for_players'
    case 'placing':
      return state.players[you].fleet
        ? 'waiting_for_placement'
        : 'place_your_ships'
    case 'playing':
      if (isEliminated(state, you)) return 'eliminated'
      return state.turnPlayer === you ? 'your_turn' : 'their_turn'
    case 'finished':
      return state.winner === you ? 'you_won' : 'you_lost'
  }
}
