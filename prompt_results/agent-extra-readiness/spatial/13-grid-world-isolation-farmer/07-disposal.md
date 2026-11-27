# Stage 7 — Disposal

## Question

Drop one world and confirm the other still ticks without stale or shared state.

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (line 17): "Worlds are disposed by dropping the reference" (source comment `grid-tick.ts:175-176`); `lat.md/architecture.md#Run lifecycle` keeps persistence/commits beside the run. `lat.md/runner-internals.md#Concurrency and commit helpers` (line 53) names `snapshotSessionGrid` as the commit hook that reads `session.gridWorld.store`.

## What works

- Disposal is reference-drop, and the world really is independent. Probe: after `sA.gridWorld.store.clear()` and `sA.gridWorld.rollupCache.entries.clear()`, A's store was 0 while B's store stayed 1→1 with its `1::F-001` entry still present. A subsequent `end_phase` on B advanced B's clock to tick 2 and produced fresh diagnostics with phase `afternoon`; no exception, no stale reference.
- `resetGridTickStore(world)` (`grid-tick.ts#resetGridTickStore:205-208`) clears only the passed world's map (and `lastStats`), so an explicit reset also cannot damage a peer.
- Batch rollback is world-aware: `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable:90` clones `session.gridWorld.store`, and `#restoreSessionMutable:130-136` clears/rewrites that world's store and clears its cache entries. A reverted transaction cannot leak into another session.
- Season commit is world-aware: `src/farmbench/runner/session-commit.ts:25-31` iterates `session.gridWorld.store` and calls `snapshotSessionGrid` with that world, so persisted grid truth comes from the owner.

## What is broken or missing for an AI agent

- There is no agent-visible disposal or world identity to assert against. After A is dropped, B's `get_grid_status` still returns the same four `liveGrid` keys with no indication that it survived a peer's disposal; the probe had to read `s.gridWorld.store.size` directly (F4).
- Disposal is implicit ("drop the reference"). No public tool or dispatcher method closes/disposes a session world, so an agent or harness cannot deliberately release one session to test isolation through the tool surface.
- The module-global `gridStore` (`grid-tick.ts:192`) and `globalRollupCache` remain alive for direct callers; dropping one session does not clear those, so a direct-engine caller could still observe stale global state (latent, not a live-session defect).

## Fix

1. Surface `worldId`, `storeEntries`, and a `cacheVersion` in `get_grid_status` so an agent can confirm its world survived a peer's drop (Stage 1 fix 1).
2. Add an explicit `disposeSession(session)` helper in `dispatcher.ts` that clears `session.gridWorld.store` and `session.gridWorld.rollupCache.entries`, and expose a dev-only tool if persona probes need it.
3. Keep the global fallbacks test-only (Stage 2 fix 2) so disposal semantics are unambiguous.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#GridWorld:178-182`, `#createGridWorld:185-189`, `#resetGridTickStore:205-208`; `src/farmbench/runner/session-snapshot.ts:90,130-136`; `src/farmbench/runner/session-commit.ts:25-31`; `lat.md/runner-internals.md#Concurrency and commit helpers:53`; `isolation-probe.ts` field `disposal`.
