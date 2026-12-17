import type { GameResponse } from '@battleships/shared/api'
import { CopyLink } from '../../components/copy-link'
import { Banner, Button, Panel } from '../../components/ui'
import { playerName, seat } from '../../lib/format'

interface Props {
  view: GameResponse
  busy: boolean
  onStart: () => void
}

export function WaitingScreen({ view, busy, onStart }: Props) {
  const joined = view.players.filter((p) => p.joined && p.online).length
  const everyoneLeft =
    view.isHost &&
    joined === 1 &&
    view.players.some((p) => p.index !== view.you && p.joined)
  return (
    <div className="flex flex-col gap-4">
      <Banner tone={everyoneLeft ? 'bad' : 'neutral'}>
        {everyoneLeft
          ? 'Uh oh, everyone else has left 😢 Send a link to bring friends back!'
          : view.isHost
            ? `${joined} ${joined === 1 ? 'player is' : 'players are'} here. Press Start when your friends are in!`
            : 'Waiting for the host to start the game…'}
      </Banner>

      <Panel>
        <h2 className="mb-2 text-xl font-bold">Who's here</h2>
        <ul className="flex flex-wrap gap-2">
          {view.players.map((p) => (
            <li
              key={p.index}
              className={`rounded-full px-4 py-2 text-lg font-bold ${seat(p.index).bg} ${p.joined && p.online ? '' : 'opacity-30'}`}
            >
              {playerName(p.index)}
              {p.index === view.you ? ' (you)' : ''}
              {p.joined && !p.online ? ' (left)' : ''}
            </li>
          ))}
        </ul>
      </Panel>

      {view.isHost && (
        <Panel>
          <p className="mb-3 text-slate-700">
            Send each friend their own link. Links that nobody opens are dropped
            when you press Start.
          </p>
          <div className="mb-4 flex flex-col gap-3">
            {view.invites.map((invite) => (
              <CopyLink
                key={invite.player}
                label={`${playerName(invite.player)}${invite.joined ? ' ✅ joined' : ''}`}
                url={`${window.location.origin}${invite.path}`}
              />
            ))}
          </div>
          <Button onClick={onStart} disabled={!view.canStart || busy}>
            Start the game! 🚀
          </Button>
          {!view.canStart && (
            <p className="mt-2 text-sm text-slate-600">
              You need at least 2 players to start.
            </p>
          )}
        </Panel>
      )}
    </div>
  )
}
