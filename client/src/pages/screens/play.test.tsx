import type { GameResponse } from '@battleships/shared/api'
import { DEFAULT_CONFIG } from '@battleships/shared/types'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PlayScreen } from './play'

function makeView(overrides: Partial<GameResponse> = {}): GameResponse {
  const player = (index: number) => ({
    index,
    joined: true,
    online: true,
    ready: true,
    eliminated: false,
  })
  return {
    id: 'g',
    seriesId: 's',
    gameNumber: 1,
    phase: 'playing',
    status: 'your_turn',
    config: DEFAULT_CONFIG,
    you: 0,
    isHost: true,
    yourTurn: true,
    turnPlayer: 0,
    players: [player(0), player(1), player(2)],
    ownBoard: { fleet: [], incoming: [] },
    opponents: [1, 2].map((p) => ({
      player: p,
      eliminated: false,
      shots: [],
      sunk: [],
    })),
    lastShot: null,
    skips: [],
    turn: 0,
    winner: null,
    startedAt: 1,
    finishedAt: null,
    stats: { players: [], turns: 0, durationMs: 0 },
    invites: [],
    canStart: false,
    ...overrides,
  }
}

describe('PlayScreen', () => {
  it('fires at the clicked square of the clicked opponent board', () => {
    const onFire = vi.fn()
    render(<PlayScreen view={makeView()} busy={false} onFire={onFire} />)
    const board = screen.getByRole('region', { name: /Green Turtle/ })
    fireEvent.click(within(board).getByRole('button', { name: 'B3' }))
    expect(onFire).toHaveBeenCalledWith(2, { row: 1, col: 2 })
  })

  it('does not fire when it is not your turn', () => {
    const onFire = vi.fn()
    const view = makeView({ yourTurn: false, turnPlayer: 1 })
    render(<PlayScreen view={view} busy={false} onFire={onFire} />)
    const board = screen.getByRole('region', { name: /Blue Whale/ })
    fireEvent.click(within(board).getByRole('button', { name: 'A1' }))
    expect(onFire).not.toHaveBeenCalled()
  })
})
