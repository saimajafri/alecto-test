## Brief: my understanding

- Extend the working 2-player Battleships to **2–6 human players**, free-for-all. The last player with ships wins, and 2-player must keep working.
- On your turn you pick **any remaining opponent** and fire one shot. Damage from all attackers counts toward sinking that fleet. Losing your whole fleet eliminates you, and eliminated players are skipped.
- Everyone sees their own board and every other player's board (hits and misses only, never ship positions). The server is authoritative and hidden information must never leak through the API.
- The main test is that it's **fun for a 7-year-old and their friends**.
- Tests should cover turn rotation, targeting, shared damage, elimination, player limits and no hidden-info leaks.

# Decisions

## Product

- **[14:25] 2–6 players, free-for-all**: the brief requires it (traditional Battleships is 2), and the existing game was hard-wired to 2. Last fleet standing wins.
- **[14:29] Host-started lobby, no mid-game joining**: the host gets 6 links up front, friends join by opening theirs, and the host presses Start once 2+ are present. Unopened links are dropped. Traditional Battleships has no late joiners, and a mid-game join would need late fleet placement and turn-order changes. Rejected: fixed player count up front (less flexible) and open joining (too complex for the time).
- **[14:25] Designed for 7-year-olds**: bright colours, big tap targets, few words, emoji. Rejected: the original slate-grey look.
- **[14:37] Sea-creature seats instead of names**: each seat is a colour plus an animal (🦀 Red Crab, 🐳 Blue Whale…), so kids can say "the turtle's turn" and nobody has to type. Rejected: name entry (extra step, spelling, moderation).
- **[14:37] Eliminated players keep watching**: they still see every board and whose turn it is. Rejected: a "you lost" dead end, no fun while friends keep playing.
- **[14:37] One shot per cell per board, by anyone**: keeps shared damage simple and stops wasted turns.
- **[15:02] Host gets join/leave toasts in the lobby**: "X joined 🎉 / X left 👋", plus a red "everyone else has left" banner when nobody is left. Rejected for now: toasts for every player mid-game.
- **[15:14] Play-screen layout and cues**: found in testing that "Your turn" sat above your own board, which you can't shoot, with the boards you can shoot below the fold. Opponent boards now come first, with a sticky fleet column on wide screens (below the targets on narrower ones). The grid adapts: 1 opponent gets one big board, 2–3 go two across, 4–5 go two across and three on very wide screens. The aiming player's board glows and shows a bouncing "🎯 aiming…" badge. Orange only means "tap this board to shoot". Animation is off for reduced-motion users. Rejected: tabs or one enlarged board with thumbnails (hide what others are doing).

## Technical

- **[14:37] One flat shot log; elimination is derived**: every shot records `by` and `target` in one ordered list, `PlayerIndex` is just a seat number, and a player is out when their whole fleet is sunk by shots at their board. No stored elimination flag that could drift. Rejected: per-shooter shot lists (cannot say whose board a shot hit).
- **[14:37] Start drops unopened links server-side**: unjoined seats are removed and their tokens kept in `closedTokens`, so late openers get a clear 403 "already started". Seats renumber, but the host stays seat 0, so Start also requires the host to be present.
- **[14:37] Views carry only revealed information**: other players appear as shots plus fully sunk ships, and fleets and tokens never leave the server (tested).
- **[15:02] Presence is in-memory, with an instant leave signal**: every request, including the 1s poll, refreshes a last-seen time. A closing page sends `sendBeacon` to `/leave`, so the host sees it within about a second, and a refresh heals on the next poll. A 30s timeout is only the backstop for crashes and sleeping phones. Rejected: persisting presence in SQLite (a write per poll, stale after restart), WebSockets (bigger change), and a short timeout alone (drops phones that merely switch apps).
- **[15:19] Read the request body before loading the game**: loading first let two simultaneous requests (six players pressing Ready) overwrite each other's save and lose a fleet. Reading first means load, apply and save happen with no await between them. Rejected: version checks or transactions (heavier, unnecessary with a single synchronous store).
- **[15:22] Skip the turn of a player who has been gone for 10s**: found in testing, the game stalled when it reached someone who had left. The server passes their turn on (on the next poll), and they rejoin the rotation if they come back. The 10s wait means a page refresh costs nothing. Everyone gets a toast ("🐙 Purple Octopus left, so we skipped their turn 👋 🐢 Green Turtle is up!"), driven by a `skips` list in the game state. Rejected: eliminating them (unfair if they return) and a longer wait (kids would sit watching a frozen game).

## Deferred / out of scope

- **Rematch and series scores**: cut to reach a working N-player game first. This was an existing feature, so it's a regression to revisit first.
- **Per-player live stats and the two-pane "play both sides" page**: not needed for the thin slice. Stats still show on the end screen. Test with several tabs instead.
- **Disconnects during placement**: a player who leaves before confirming their fleet still stalls the start. Turns are skipped once play begins, but placement has no timeout.
- **Leave-confirmation prompt mid-game**: tracked, not built. Browsers show only a generic message, and it's unreliable on mobile.
- **Mini view of your own fleet pinned to a corner**: cut after 15:10 as a new feature, to free space on tablets.
- **Host can see every friend's private link**: needed for sharing, but the host could open one and see that player's fleet. A fix would be claiming a seat on first open.
- **Dropped players cannot rejoin**: someone dropped at Start (for example a sleeping phone) is out, and there is no "away" warning or host handover.
- **Sound and celebrations**: there are colours, animation and clear turn cues, but no sound and no hit, sink or win celebration (sound effects, confetti). Likely the biggest remaining boost to "fun" for 7-year-olds, so the first next improvement after the gaps above.
