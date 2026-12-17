import type { GameResponse } from '@battleships/shared/api'
import { Banner, Button, Panel } from '../../components/ui'
import { duration, percent, playerName } from '../../lib/format'
import { navigate } from '../../lib/router'

export function PostGameScreen({ view }: { view: GameResponse }) {
  const won = view.status === 'you_won'
  const { stats } = view

  return (
    <div className="flex flex-col gap-4">
      <Banner tone={won ? 'good' : 'bad'}>
        {won
          ? '🏆 You won! You are the last one floating!'
          : `🏆 ${playerName(view.winner ?? 0)} wins!`}
      </Banner>

      <Panel>
        <h2 className="mb-2 text-xl font-bold">How everyone did</h2>
        <table className="w-full text-left">
          <thead>
            <tr className="text-slate-500">
              <th className="font-normal">Player</th>
              <th className="font-normal">Shots</th>
              <th className="font-normal">Hits</th>
              <th className="font-normal">Accuracy</th>
              <th className="font-normal">Ships sunk</th>
            </tr>
          </thead>
          <tbody>
            {stats.players.map((s, i) => (
              <tr
                // biome-ignore lint/suspicious/noArrayIndexKey: seats are fixed positions
                key={i}
                className="border-t border-slate-100 text-lg"
              >
                <td className="py-1 font-bold">
                  {playerName(i)}
                  {i === view.you ? ' (you)' : ''}
                  {i === view.winner ? ' 🏆' : ''}
                </td>
                <td>{s.shots}</td>
                <td>{s.hits}</td>
                <td>{percent(s.accuracy)}</td>
                <td>{s.shipsSunk}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-slate-600">
          {stats.turns} turns · {duration(stats.durationMs)}
        </p>
      </Panel>

      <div className="text-center">
        <Button onClick={() => navigate('/')}>Play a new game 🎉</Button>
      </div>
    </div>
  )
}
