import { describe, expect, it } from 'vitest'
import { applyEvent } from './game'
import {
  fireAt,
  gameInPlay,
  newGame,
  passTurn,
  sinkFleet,
} from './test-fixtures'
import { viewFor } from './view'

describe('viewFor', () => {
  it('never includes other fleets or tokens', () => {
    const state = fireAt(gameInPlay(3), 0, 1, 0, 0)
    const view = viewFor(state, 2, 5000)
    expect(view.ownBoard.fleet).not.toBeNull()
    expect(JSON.stringify(view)).not.toContain('token')
    expect(view.opponents.map((o) => o.player)).toEqual([0, 1])
    for (const opponent of view.opponents) {
      expect(opponent).not.toHaveProperty('fleet')
      expect(opponent.sunk).toEqual([])
    }
    // Everyone can see the shot at player 1, and who fired it.
    expect(view.opponents[1].shots).toEqual([state.shots[0]])
    expect(view.lastShot).toEqual(state.shots[0])
  })

  it('reveals a ship only once every cell of it is hit', () => {
    let state = fireAt(gameInPlay(3), 0, 2, 4, 0)
    expect(viewFor(state, 1, 0).opponents[1].sunk).toEqual([])
    state = fireAt(state, 1, 2, 4, 1)
    expect(viewFor(state, 0, 0).opponents[1].sunk).toEqual([
      {
        name: 'Destroyer',
        cells: [
          { row: 4, col: 0 },
          { row: 4, col: 1 },
        ],
      },
    ])
  })

  it('derives a status for each player', () => {
    const lobby = newGame()
    expect(viewFor(lobby, 0, 0).status).toBe('waiting_for_players')

    const playing = gameInPlay(3)
    expect(viewFor(playing, 0, 0).status).toBe('your_turn')
    expect(viewFor(playing, 1, 0).status).toBe('their_turn')

    const out = sinkFleet(playing, 0, 1)
    expect(viewFor(out, 1, 0).status).toBe('eliminated')
    expect(viewFor(out, 1, 0).players[1].eliminated).toBe(true)

    const done = sinkFleet(out, 0, 2)
    expect(viewFor(done, 0, 0).status).toBe('you_won')
    expect(viewFor(done, 2, 0).status).toBe('you_lost')
  })

  it('marks only seat 0 as host', () => {
    const state = applyEvent(newGame(), { type: 'join', player: 0 }, 1)
    expect(viewFor(state, 0, 0).isHost).toBe(true)
    expect(viewFor(state, 1, 0).isHost).toBe(false)
  })

  it('reports per-player stats', () => {
    let state = fireAt(gameInPlay(2), 0, 1, 0, 0, 1500)
    state = passTurn(state, 1)
    const view = viewFor(state, 0, 2004)
    expect(view.stats.players[0]).toEqual({
      shots: 1,
      hits: 1,
      accuracy: 1,
      shipsSunk: 0,
    })
    expect(view.stats.players[1].accuracy).toBe(0)
    expect(view.stats.turns).toBe(2)
  })
})
