# Process-global maps and dirty invalidation

## Scope

Module-level maps must be keyed by session/world/seed state, or be immutable, so one session cannot observe or invalidate another session's cached data. A dirty chunk must invalidate only the affected world's roll-up.

Design anchors: `lat.md/spatial-internals.md` ("Grid IO", "Cell addressing and hashing"), `lat.md/runner-internals.md` ("Concurrency and commit helpers"), `lat.md/design-decisions.md` ("Immutable state", "Resource discipline").

## Source verified

| Module-level map | Key / scope | Assessment |
|---|---|---|
| `src/farmbench/engine/spatial/grid-tick.ts#gridStore` (line 366) | `${seed}::${fieldId}` key; sessions pass an explicit `world.store` (line 361 `resolveStore`) | Sessions never touch the default map |
| `src/farmbench/engine/spatial/grid-tick.ts#pendingZoneCommitDeltas` (line 420) | Unscoped `fieldId::zoneId`; `pendingZoneCommitDeltasByWorld` / `BySeed` exist but are unused by the producer | **Latent leak (F-02)** |
| `src/farmbench/engine/spatial/grid-tick.ts#lastStats` (line 328) | Process-global; world copy stored on `world.lastStats` | **Runtime-confirmed leak via tool (F-01)** |
| `src/farmbench/engine/spatial/parallel/rollup-cache.ts#liveCaches` (line 38) | WeakRef list of all caches; `notifyZoneCommits` bumps all; `liveRollupCacheStats` lists all | Cross-session invalidation/telemetry only (F-03, F-07) |
| `src/farmbench/engine/observe.ts#OBSERVATION_CACHE` | `WeakMap<FarmState, Map<...>>` | Keyed by state object identity |
| `src/farmbench/providers/prompt.ts#OBSERVATION_BODY_CACHE` | `WeakMap<object, ...>` | Keyed by state object identity |
| `src/farmbench/engine/facade.ts#NAV_CACHE` | `WeakMap<FarmState, RunNavSnapshot>` | Keyed by state object identity |
| `src/farmbench/core/canonical.ts#CANONICAL_STRING_CACHE` | `WeakMap<object, string>` | Keyed by subtree object identity |
| `src/farmbench/engine/weather.ts#WET_STATE_CACHE` (line 327) | `${seed}:${regime}` | Seed-keyed |
| `src/farmbench/core/rng.ts#prefixCache` / `#uniformCache` | Framed `(seed, stream)` and `(seed, stream, day, phase, index)` | Seed-keyed |
| `src/farmbench/runner/scenario-library.ts#lensSeedProfitability` | `Map<seed, Promise<boolean>>` | Seed-keyed memo of a deterministic run |

## Runtime findings

1. **Cross-session `get_grid_status` telemetry leak (F-01).** `src/farmbench/tools/registry/grid.ts:97` calls `lastGridTickStats()` without the session's world, so the tool reads the process-global `lastStats` written by whichever session ticked last. Probe `/tmp/grid-status-leak-probe3.ts`: session B at `day 1 afternoon` had own `lastGridTickStats(B.gridWorld)` phase `morning`, but `get_grid_status` reported `lod.phase: "afternoon"`, matching session A's last tick. The tool output is agent-visible; the state hash itself is unaffected.
2. **Unscoped pending zone-commit deltas (F-02).** `src/farmbench/engine/crop-zone-commit.ts:2042` and `:2051` call `queueZoneCommitDelta(delta)` with no scope, and `grid-tick.ts#drainZoneCommitDeltas` (line 481) always includes the unscoped map. In the current synchronous tick the scheduler commit and the grid tick drain run in the same tick, so this is latent; any await separation or direct `applyZoneDECommit` call would let another session's grid tick drain the delta into its own raster.
3. **Operator telemetry lists all live cache scopes (F-03).** `src/farmbench/runner/session-commit.ts:50` sets `scopes: liveRollupCacheStats()`. Probe `/tmp/session-cache-hits-probe.ts` with one session reported two scopes (`world-1`, `world-2` — the global cache plus the session's). Cache values are not included, only scope names/versions/counts.
4. **Cross-session invalidation (F-07).** `notifyZoneCommits` bumps every live cache, so a zone commit in session A increments session B's `version`/`bumps` and forces recompute. Values stay correct (memo-only) but this is avoidable cross-talk.

## Rejection codes and score effects

- All probe tool calls returned `code: "OK"`; no guard rejected a cache operation.
- `PHASE_NOT_ALLOWED` was observed only on `end_phase`/`advance_one_day` at the reflection boundary, unrelated to caches.
- Score effect: none. `stateHash` and `navCents` were invariant across cache-only probes.

## Status

- Evidence class: `runtime-probed` (F-01, F-03) and `source-verified` (F-02, F-07)
- Outcome: **Pass on cache values; findings on telemetry and unscoped queue** — see [findings-and-fixes.md](findings-and-fixes.md).

