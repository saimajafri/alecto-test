## Saima Jafri's submission

Multiplayer Battleships for 2–6 players, free-for-all, built on the provided two-player game and aimed at being fun for 7-year-olds and their friends.

### How to run

Requires Node.js 22.13+.

```bash
npm install
npm run dev
```

- App: http://localhost:5173 (Vite, proxies `/api` to the backend)
- API: http://localhost:8787
- Checks: `npm run check` (lint, typecheck and tests), or `npm run lint`, `npm run typecheck`, `npm test` individually
- Reset data: stop the server and delete `server/data/battleships.db*`

**To play:** open the app and click **Start a new game**. You become the host, and the next page shows a link for each friend. Open each link in a separate tab or window, press **Start** once at least 2 players are in, then everyone places their fleet and takes turns.

### What I built

- **Lobby:** the host gets 6 links up front, friends join by opening theirs, and the host presses Start. Unopened links are dropped and late openers see "already started". The host sees join and leave toasts.
- **Engine:** server-authoritative. Turns rotate and skip eliminated players, damage from every attacker counts on each board, and the last fleet standing wins. Views expose only shots and sunk ships.
- **Kid-friendly UI:** bright colours, sea-creature seats instead of names, short wording, and one board per opponent. The player currently aiming glows and shows a "🎯 aiming…" badge, and the boards you can shoot come first.
- **Presence:** the server tracks who is online, using the page's own polling plus a leave signal when a tab closes. Start is blocked unless 2 or more players are present, and a player who has left has their turns skipped, with a toast telling everyone whose turn was skipped.
- **Tests:** 53 tests covering start and lobby rules, turn rotation, targeting, shared damage, elimination, simultaneous placement and hidden-information leaks.

### API changes

The original README's endpoint table is out of date. Now: `POST /api/games` returns 6 links, `GET /api/games/:id` joins and returns your view, `POST /start` (host only), `POST /place`, `POST /fire` with `{targetPlayer, row, col}`, and `POST /leave`. The rematch endpoint is gone.

### Key decisions

See [DECISIONS.md](./DECISIONS.md). Highlights:

- Host-started lobby with 6 pre-made links, and no joining after Start.
- Sea-creature seats and a single glowing "aiming" cue, designed for 7-year-olds.
- One flat shot log, with elimination derived from it.
- In-memory presence with an instant leave signal and a 30s backstop.
- Fixed a race where simultaneous placements could overwrite each other.

### Known limitations

- **Rematch and series scores are gone.** They existed in the original game and I cut them for time, so "Play a new game" starts a fresh one. The two-pane "play both sides" page is gone too.
- **Manual testing is partial.** I ran 3 or more players in separate windows, but not a full 6-player game to the end, and I haven't checked reopening a link mid-game.
- **Disconnects:** during play, a player who has been gone for 10s has their turns skipped, and they rejoin if they return. During fleet placement there is no timeout, so a player who leaves then stalls the start.
- **Dropped players cannot rejoin:** this includes a sleeping phone at Start. There's no host handover if the host leaves the lobby.
- **The host can see friends' private links,** so could open one and see that player's fleet.
- **No custom names:** seats are fixed animals.
- **Client tests are thin:** there are no tests for the lobby, waiting screen or toasts, and the layout hasn't been checked on a real tablet.
- **Old saved games** use a previous format, so delete the database file after pulling.

### What I'd do next

- Bring back rematch and series scores for N players.
- A timeout for players who leave during placement, and an "away" state before dropping anyone at Start.
- Let each player claim a seat on first open, so the host's links can't be used to peek.
- A mini view of your own fleet pinned to the side for tablets, plus a hit and sink celebration with sound.
- A leave-confirmation prompt mid-game, and tests for the lobby and toasts.

### How I used AI tooling

I used Claude Code in VS Code to read the codebase, draft the plan and write code. I set the product direction (audience, scope, lobby behaviour, UX), reviewed each change in the browser and decided which review findings to fix. The decisions and trade-offs are logged in DECISIONS.md as they were made.
