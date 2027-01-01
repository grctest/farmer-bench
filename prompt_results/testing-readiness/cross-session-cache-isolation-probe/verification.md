# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed-seed runtime probes (`--seed` equivalent seeds `1` and `2`).

## Documents read

The non-test `lat.md` docs were read and the remaining top-level `lat.md/*.md` files were scanned for cache/isolation claims. Focus docs:

- `lat.md/spatial-internals.md` — grid worlds, roll-up caches, dirty chunks.
- `lat.md/runner-internals.md` — run-scoped session state and dispatcher caches.
- `lat.md/design-decisions.md` — purity and per-session authority rules.
- `lat.md/validity.md` — why cross-run leakage breaks comparability.
- Plus `README.md`, `simulation.md`, `testing.md`, `invariants.md`, `tool-plumbing.md`, `spatial-realism.md`, `catalog.md`, `validity-evidence.md`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean` | yes | yes | yes | 5 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 40 |
| `src/farmbench/core/canonical.ts#canonicalHash` | yes | yes | yes | 157 |
| `src/farmbench/validity/bundles.ts#compareRunArchives` | yes | yes | yes | 1 (declaration only; test caller only) |
| `src/farmbench/engine/spatial/parallel/rollup-cache.ts#markRollupDirty` | yes | yes | yes | 4 |
| `src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits` | yes | yes | yes | 4 |
| `src/farmbench/engine/spatial/grid-tick.ts#createGridWorld` | yes | yes | yes | 6 |
| `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats` | yes | yes | yes | 4 |
| `src/farmbench/engine/spatial/grid-tick.ts#queueZoneCommitDelta` | yes | yes | yes | 4 |

## Source files cited

- `src/farmbench/core/canonical.ts`
- `src/farmbench/engine/spatial/grid-tick.ts`
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts`
- `src/farmbench/engine/crop-zone-commit.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/facade.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/session-commit.ts`
- `src/farmbench/runner/session-snapshot.ts`
- `src/farmbench/tools/registry/grid.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/catalog/loader.ts`
- `src/farmbench/validity/bundles.ts`

## Suites run

`bun test tests/unit/parallel-rollup-cache.test.ts` — 7 pass, 0 fail (includes `two-session world isolation > interleaved end_phase calls keep seeds, rasters and caches independent`).

## Runtime probes

All probes ran under Bun from `/tmp/` against the workspace source; no repo files were modified.

1. `/tmp/cache-isolation-probe.ts`
   - Grid-world isolation: two `FieldGrid`s sharing `fieldId` under one cache returned `16.5` and `100` with 2 misses / 0 hits.
   - Dirty invalidation: mutation + `markRollupDirty` moved `16.5 -> 140.25` matching fresh `zoneMean`; scoped caches unaffected.
   - Registry memoization: cached catalog identity stable, `fresh` object same hash, bundle frozen, mutation throws.
   - Determinism / cross-seed: seed-1 sessions identical state hash, seed-2 differs; checksums follow.
2. `/tmp/grid-status-leak-probe3.ts`
   - Session B (`afternoon`) reported `lod.phase: "afternoon"` from session A's tick while B's own world stat was `"morning"` — cross-session telemetry leak.
3. `/tmp/session-cache-hits-probe2.ts`
   - First `get_grid_status` after one phase: `misses=2`; second: `hits=2`; state hash unchanged.
4. `/tmp/session-cache-hits-probe.ts`
   - One session's operator telemetry listed 2 live cache scopes (`world-1`, `world-2`), showing `liveRollupCacheStats()` is process-wide.

## Summary

- Anchors checked: 9
- Missing anchors: 0
- Zero-caller anchors: 1 (`compareRunArchives` — now wired via `compare-archives`)
- Unresolved `lat.md` references: 0
- Runtime findings: F-01 (cross-session `lastGridTickStats` leak), F-02 (unscoped zone delta queue), F-03 (all-scope telemetry), F-04 (mutable `SURFACE_CACHE` Set)

## Post-implementation verification

Commands run on 2026-12-30 after the fixes above (targeted only; no full-repo
sweep):

| Command | Result |
|---|---|
| `bun test tests/unit/cross-session-cache-isolation.test.ts` | 6 pass, 0 fail (F-01, F-03, F-04, F-05, F-06, F-07) |
| `bun test tests/unit/engine/zone-commit-grid-delta.test.ts` | 5 pass, 0 fail (including F-02 scoped-delta and unscoped-ignored tests) |
| `bun test tests/unit/parallel-rollup-cache.test.ts` | 7 pass, 0 fail (roll-up cache, two-session isolation, broadcast hook) |
| `bunx biome check <11 touched source/test files>` | 0 errors |
| `bun test tests/unit/engine/enh-slice-02b.test.ts` | 7 pass, 1 fail — pre-existing unrelated failure in `nutrient raster pools` (fails identically with the `drainZoneCommitDeltas` change reverted; no nutrient code was touched) |

The earlier `/tmp/` probe scripts were not present in this container; the new
regression tests reproduce each previously reported runtime failure and assert
the corrected behavior. No `lat.md` change was needed, so `lat check` was not
run. No golden/reference artifacts were regenerated.

