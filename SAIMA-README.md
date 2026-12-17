## Saima Jafri's submission

Multiplayer Battleships (2–6 players, free-for-all) built on the provided two-player game, aimed at being fun for 7-year-olds and their friends.

> Status: work in progress. Sections below describe the current state and are updated as features land.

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

- _Nothing yet. Planned thin slice: a 2–6 player game, created with a player count, each player on their own link, turn rotation that skips eliminated players, and a kid-friendly UI._

### Key decisions

See [DECISIONS.md](./DECISIONS.md). Highlights:

- 2–6 players, free-for-all, last fleet standing wins.
- Visual design and wording aimed at 7-year-olds: bright, chunky, minimal text.

### Known limitations

- None recorded yet; will list what I cut (e.g. rematch/series scoring for N players, dev "play all sides" page) once decided.

### What I'd do next

- To be filled in at wrap-up.

### How I used AI tooling

I used Claude Code in VS Code to read the codebase, draft the tech plan and write code. I set the product direction (audience, scope, priorities) and review each change; decisions and trade-offs are logged in DECISIONS.md as they're made.
