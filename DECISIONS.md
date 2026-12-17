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

## Technical

- **[HH:MM] Decision** - Why. Trade-off / alternative considered.

## Deferred / out of scope

- Rematch and series scores - cut to reach a working N-player game first; to revisit.
- Per-player stats and the two-pane dev page - not needed for the thin slice.
- Joining after the game has started - see lobby decision above.
