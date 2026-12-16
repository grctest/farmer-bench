# Stage 7 — Disposal

Question: dropping one world, does the other still tick without stale or shared state?

## What works

- **source-verified** a world is a plain object holding its store Map, cache and stats array (`grid-tick.ts:339-347`); dropping the session's reference lets it be collected. The rollup-cache registry holds only `WeakRef`s (`rollup-cache.ts:55,60-67`), so a dropped cache is collectable.
- **source-verified** `gridEntryFor` and the tick resolve through the passed world, so B keeps its own entries after A is dropped.
- **source-verified** `resetGridTickStore(world)` clears only the named world's store and stats (`grid-tick.ts:363-368`).

## Gaps

- `resetGridTickStore(world)` still clears the process-global `pendingZoneCommitDeltas` and `lastStats` even when a specific world is passed (`:365-367`) - a disposal side effect on other sessions.
- `liveCaches` entries linger as dead WeakRefs (stage 6).

## Fix

- Scope the pending deltas and last stats to the world (or only clear globals when no world is given), and prune dead refs.
