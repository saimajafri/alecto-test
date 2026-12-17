## Saima Jafri's submission

Multiplayer Battleships (2–6 players, free-for-all) built on the provided two-player game, aimed at being fun for 7-year-olds and their friends.

> Status: thin end-to-end slice working; polish in progress.

### How to run

Requires Node.js 22.13+.

```bash
npm install
npm run dev
```

- App: http://localhost:5173 (Vite, proxies `/api` to the backend)
- API: http://localhost:8787
- Checks: `npm run check` (lint + typecheck + tests), or individually `npm run lint`, `npm run typecheck`, `npm test`
- Reset data: stop the server and delete `server/data/battleships.db*`

### What I built

- A 2–6 player free-for-all: the host creates a game and gets 6 links, friends open theirs, the host presses Start, and unopened links are dropped.
- Server-authoritative engine: turn rotation that skips eliminated players, shared damage on every board, last fleet standing wins. Views only expose shots and sunk ships.
- A kid-friendly UI: bright colours, sea-creature seats, short wording, one board per opponent.
- Updated tests for the new rules (start/lobby, rotation, targeting, shared damage, elimination, no hidden-info leaks).

### Key decisions

See [DECISIONS.md](./DECISIONS.md). Highlights:

- 2–6 players, free-for-all, last fleet standing wins.
- Visual design and wording aimed at 7-year-olds: bright, chunky, minimal text.

### Known limitations

- No rematch or series scores (cut for time; "Play a new game" creates a fresh game).
- No mid-game joining; players who haven't opened their link before Start are dropped.
- The old "play both sides" dev page is removed; test with several tabs or private windows.
- Players cannot choose names; seats are fixed animals.
- Not yet manually tested with 6 players in the browser.
- The host's page lists friends' private links, so a host could open one and see that player's fleet.
- Players dropped at Start (for example a sleeping phone) cannot rejoin, and there is no host handover if the host leaves the lobby.
- A player who disconnects after Start stalls the game; there is no skip or forfeit.

### What I'd do next

- To be filled in at wrap-up.

### How I used AI tooling

I used Claude Code in VS Code to read the codebase, draft the tech plan and write code. I set the product direction (audience, scope, priorities) and review each change; decisions and trade-offs are logged in DECISIONS.md as they're made.
