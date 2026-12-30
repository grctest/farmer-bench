# 08 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that isolation
holds, or is it only asserted in tests?

## Design docs

- `lat.md/spatial-realism.md#Grid truth` — `gridLiveChecksum` lets operators
  compare live state across sessions; `gridQualityFactorFor` carries settled
  quality into scoring.
- `lat.md/spatial-realism.md#Parallel determinism and caching` — cache
  invalidation is memo-only and never changes hashes.

## What the tree exposes

- Agent-facing: `get_grid_status` (`tools/registry/grid.ts:135–230`) returns
  per-field `liveGrid.checksum`, `liveGrid.liveChecksum`,
  `liveGrid.cache = {scope, version, bumps}` and `moistureMm` for the session's
  world.
- Operator-facing: `sessionSpatialTelemetry`
  (`runner/session-commit.ts:42–53`) returns the session's
  `gridLiveChecksum`, `rollupCacheStats`, and all live cache scopes;
  `sessionOperatorTelemetry` embeds it (`dispatcher.ts:624–669`) and
  `season/attempt.ts:700` records it in the attempt manifest.
- `get_observation` (`dispatcher.ts:1684–1688` → `withObservationRounds`) carries
  no spatial telemetry; the agent must call `get_grid_status` for grid evidence.
- Durable snapshot path: `snapshotSessionGrid` (`session-commit.ts:17–35`) and
  `getGridStatus`/`readLatestGridSnapshots` (`persistence/grid-snapshots.ts`)
  persist snapshots and dirty-chunk ids.

## Probe (seed 1)

- `sessionSpatialTelemetry(sessionA)` reported its own checksum
  (`e07e2dd4`) and cache stats (`version:5, hits:2, misses:4, bumps:5,
  lastBumpReason:"zone-commits:1"`), and listed all live scopes — a cross-session
  metadata exposure (F-05).
- `get_observation` on session A contained no `rollupCache` or `gridQuality`
  key.
- The seed-1 opening field has zones but no planted stand, so after Night
  `state.gridQuality.fields` was `{}`; grid ticks still allocate and advance
  rasters, but no quality settlement is observable without a crop.

## Year-scale evidence

- `realism/bench/bench.json` is the committed seed-1 full-year (`ticks: 1460`)
  artifact. It records `finalStateHash`
  (`a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`) and tick /
  night-close timings, but **no** `gridLiveChecksum`, cache scope/version or
  two-session comparison.
- `tests/unit/parallel-rollup-cache.test.ts` proves two-session isolation over
  four interleaved phases (test passed: 29,476.93 ms), and the short probes here
  prove the same through `invokeTool`; no committed script runs a 365-day
  two-session isolation check.
- Therefore year-scale isolation is asserted in unit tests and short probes only;
  it is not observable from the committed year artifact. Recorded as **F-07
  (Low)**.

## Fix

- Extend the year bench (`scripts/bench/tick-bench.ts` / `bench.json`) to
  record terminal `gridLiveChecksum` and per-cache scope/version/bumps, and add
  a committed seed-1 two-session interleaved year probe that compares both
  worlds.
- Expose full `rollupCacheStats` (hits/misses/entries) in `get_grid_status`
  so cache independence is visible in seeded runs.
- Keep `sessionSpatialTelemetry`'s `scopes` scoped to its own session (F-05).
