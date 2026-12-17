## Brief: my understanding

- Requirements:
  - Extend the working 2-player Battleships to **2–6 human players**, free-for-all; last player with ships wins. 2-player must keep working.
  - Each player has their own fleet; on your turn you pick **any remaining opponent** and fire one shot. Damage from all attackers counts toward sinking that fleet. Losing your whole fleet eliminates you; eliminated players are skipped.
  - Everyone sees their own board plus every other player's board (hits/misses only, never ship positions).
  - Server stays authoritative; hidden information must never leak through the API.
  - The game must be **fun for a 7-year-old and their friends** (the brief's main test).
  - Update tests: turn rotation, targeting, shared damage, elimination, player limits, no hidden-info leaks.
  - Deliver this decisions doc plus honest limitations.
- Open questions (to settle before / while building):
  - How does a game start: fixed player count chosen up front, or a host presses "Start" once 2+ have joined?
  - Do rematch / series scores stay in scope for N players, or are they cut for now?
  - Can a shot hit a cell already shot at by _someone else_ on the same target board? (Plan: no, one shot per cell per target board, shared.)
  - Does the "Play both sides" dev page need to scale to 6 views, or is a link list enough?
  - Is `origin` (alecto-legal/battleships) the right place to push, or should I push to my own fork?

# Decisions

Running log of product and design decisions made during the exercise.

## Product

- **[14:25] Support 2–6 players (traditional Battleships is 2)**: brief requires 2–6, and the existing game is hard-wired to 2. Free-for-all, last fleet standing wins.
- **[14:25] Design for 7-year-olds: bright, chunky, simple**: the brief's main test is "would a 7-year-old enjoy it". Big tap targets, playful colours, few words, emoji/animation feedback. Rejected: the current slate/grey "serious" look.

- **[14:29] Host-started lobby, no mid-game joining**: players open pre-made links (up to 6) and the host presses Start once 2+ have joined; unused slots are dropped. Traditional Battleships has no late joiners, and adding one mid-game would need late fleet placement and turn-order changes. Rejected: fixed player count up front (less flexible), open joining mid-game (too complex for the time).

- **[14:37] Sea-creature seats instead of player names**: each seat is a colour + animal (🦀 Red Crab, 🐳 Blue Whale…), so kids can say "the turtle's turn" and nobody has to type. Rejected: name entry (extra step, spelling, moderation).
- **[14:37] Eliminated players keep watching**: they see every board and whose turn it is rather than being kicked out. Rejected: a "you lost" dead end, which is no fun for a 7-year-old waiting for friends.

## Technical

- **[14:37] Seats are array indices; one flat shot log**: `PlayerIndex` is a number, and every shot records `by` and `target` in one ordered list. Shared damage and elimination are derived from shots at a board, so there is no extra state to drift. Rejected: per-shooter shot lists (cannot say who a shot hit).
- **[14:37] No separate elimination state**: a player is out when all their ships are sunk, computed from shots. Turn order skips them; the last player left wins.
- **[14:37] Start drops unopened links server-side**: unjoined seats are removed and their tokens kept in `closedTokens`, so late openers get a clear 403 "already started". Seats renumber, but the host (seat 0) is always joined so they stay seat 0.
- **[14:37] A cell can only be shot once per board, by anyone**: keeps shared-damage rules simple and stops wasted turns.
- **[14:37] Views carry only revealed information**: other players appear as shots plus fully-sunk ships. Fleets and tokens never leave the server (tested).
- **[14:50] Presence = last request within 10s, kept in memory**: the page already polls every second, so any request counts as a heartbeat. Start needs 2+ present players and drops anyone who has left. Rejected: persisting presence in SQLite (writes every poll, and stale after a restart) and WebSockets (bigger change). 10s, not 2-3s, because background tabs throttle timers.
- **[15:02] Instant leave signal plus a 30s backstop**: a closing page sends `sendBeacon` to `/leave`, so the host sees it within about a second, and a refresh heals on the next poll. The heartbeat timeout moves from 10s to 30s and only covers crashes and sleeping phones. Rejected: a short timeout alone (drops phones that merely switch apps).
- **[15:02] Host gets toasts, in the lobby only**: "X joined / X left" appears for the host while waiting, and the lobby says "everyone else has left" if they all go. Rejected for now: toasts for every player mid-game.
- **[15:06] Targets above your own fleet on the play screen**: in testing, "Your turn" sat above your own board, which you can't shoot, while the boards you can shoot were below the fold. Opponent boards now come first and are highlighted with "tap to shoot" on your turn; your fleet moves beside (wide screens) or below them. Rejected: tabs between boards (hides what everyone else is doing).
- **[15:09] Board grid adapts to opponent count; your fleet is a sticky right column**: 1 opponent gets one big board, 2-3 go two across, 4-5 go three across (two rows), and your fleet stays in view while you scroll on wide screens. This is how card and board apps usually do it: a table of opponents plus your own hand pinned. Rejected: one enlarged "focus" board with a strip of thumbnails (more code, and hides the other boards).
- **[15:14] One cue per meaning on opponent boards**: whoever is aiming gets a pulsing magenta glow and a bouncing "🎯 aiming…" badge; orange only means "tap this board to shoot". The old yellow/orange pair was confusing. Boards go two across until very wide screens, so tablets get bigger cells. Animation is off for reduced-motion users.
- **[15:19] Read the request body before loading the game**: loading first let two simultaneous requests (e.g. six players pressing Ready) overwrite each other's save, losing a fleet. Reading the body first means load, apply and save happen with no await between them. Rejected: version checks or transactions (heavier, and unnecessary with a single synchronous store).
- **[15:19] Start requires the host to be present**: seat 0 must stay the host, so Start is refused if the host themself is not joined and online.

## Deferred / out of scope

- Rematch and series scores - cut to reach a working N-player game first; to revisit.
- Per-player stats and the two-pane dev page - not needed for the thin slice.
- Joining after the game has started - see lobby decision above.
- Handling players who disconnect after Start (placing or playing) - the game would wait on them; would need a skip/forfeit timer.
- Warn players before they close the tab mid-game (browser leave-confirmation prompt) - tracked as a consideration, not built yet. Browsers only show a generic message, it never fires reliably on mobile, and it should not appear in the lobby or after the game ends.
- Mini view of your own fleet pinned to a fixed corner or top bar (tap to expand), to free space for boards on tablets - cut after 15:10 as a new feature; today your fleet is a right column on wide screens and sits below the targets on narrower ones.
- Host can see every friend's private link (needed to share them), so could open one and view that player's fleet - accepted for now; fix would be claiming a seat on first open.
- Players dropped at Start for being away (e.g. a sleeping phone) cannot rejoin; no warning or "away" state yet.
- No host handover if the host leaves the lobby.
