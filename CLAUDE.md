# Working rules for this exercise

## Context

Timed technical exercise. The assignment brief is in README.md and is the source of truth. Stack: TypeScript, Node.js/Hono backend, React/Vite frontend, SQLite. Node 22.13+. The final review starts at 15:30.

## How to work

- Build the thinnest possible end-to-end slice first (SQLite → Hono API → React UI) with one happy path working. Then flesh out in priority order: core requirements → validation/error handling → edge cases → UX polish.
- Before a non-trivial change, give me a short plan (3-6 bullets) and wait for my OK. For small, obvious changes, just do them.
- Prefer existing patterns, libraries and conventions in the repo. No new dependencies without asking and justifying.
- Keep changes minimal and focused; no unrelated refactors.
- If the brief is ambiguous, ask me rather than assuming.

## Visible verification (I'm screen recording inside VS Code)

After every increment, show it working without me leaving VS Code:
- Backend: run a `curl` against the changed endpoint and show the output.
- Frontend: tell me the localhost URL and click-path to check it in VS Code's Simple Browser.
- `npm run dev` is already running in a VS Code terminal I control. Don't start a second dev server; tell me if it needs restarting.
- Run the verification commands below and report pass/fail in one line.

## Verification commands

From the repo root (read from package.json). All exist; there is no separate build check beyond these.
- Type-check: `npm run typecheck` (tsc --noEmit across all workspaces)
- Tests: `npm test` (Vitest: engine, API, client)
- Lint: `npm run lint` (Biome; `npm run lint:fix` auto-fixes)
- All three: `npm run check`
  Run `npm run check` after every increment and report pass/fail in one line.

## Terminal and git

- Handle mechanical terminal tasks yourself (git, installs, running checks). Only ask me to act when it's genuinely required.
- After each verified increment: stage, commit and push to origin automatically. Don't ask unless something is non-trivial (failing checks, destructive operations, force-push, deleting files, changing the stack).
- Commit messages: concise, imperative, conventional-commit style (e.g. `feat: add matter search endpoint`). One logical change per commit.
- Commit messages must not mention Claude, AI or any tool. No `Co-Authored-By` trailers, no "Generated with" lines.

## DECISIONS.md

Append a bullet whenever we make a product, UX, data-model, API, validation or architecture decision:
- **[HH:MM] <decision>**: <why, one line>. <trade-off or rejected alternative>.
  Record decisions, not task logs. Scope cuts go under "Deferred / out of scope" with the reason.

## SAIMA-README.md

My submission README. Keep it current as features land. Cover: how to run, what was built, key decisions (summarised from DECISIONS.md), known limitations, what I'd do next, and a short "How I used AI tooling" section. Be honest about limitations; don't overclaim. At the end, add a 2-line pointer at the top of README.md linking to SAIMA-README.md and DECISIONS.md. Don't otherwise modify the brief.

## Timing

Run `date` at the start of each increment. From 15:10 onward, start your reply with "⏰ ~15 MIN TO REVIEW - RUN /wrapup NOW", start no new features, and suggest the smallest change that leaves the app working.
