# Grid-world isolation farmer

Lens: run-scoped grid worlds keyed by seed and field keep concurrent sessions' rasters and rollup caches isolated and observable.

## Overall verdict

**Fully functional -> Partially functional** for the isolation slice. Every session owns a distinct `GridWorld` (`store` + `rollupCache`), keys are namespaced by world, the tick invalidates only the owning world's cache, and both the live checksum and cache scope/version/bumps are exposed through `get_grid_status` and the operator telemetry. Rasters and rollup caches are isolated, but the enhancement pass found one Medium cross-session leak on the observability surface: `lastGridTickStats` is module-global, so `get_grid_status` can show another world's per-field `qDayByZone`/checksum (NEW-1, canonical `F11-02`). The three original Low-severity findings remain (cross-session over-invalidation, an unpruned WeakRef registry, and a stale tool-location citation).

## Technical vs economic result

- Technical: isolation is real and source-verified. No shared mutable raster or cache entry exists between worlds; the one exception is the module-global `lastGridTickStats` display path (NEW-1), which is not a raster or cache entry but can show another world's stats.
- Economic: not assessed here. A fixed-seed 365-day run was **not re-probed** (no runtime allowed in this audit); the isolation evidence is source-verified plus committed tests (`tests/unit/parallel-rollup-cache.test.ts`, `tests/unit/engine/p1-spatial-realism.test.ts`).

## Fixed evidence setup

seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 | [stage-1-orientation.md](./stage-1-orientation.md) | Session sees checksum + cache scope/version before acting |
| 2 | [stage-2-world-creation.md](./stage-2-world-creation.md) | Each run gets its own world via the factory |
| 3 | [stage-3-key-isolation.md](./stage-3-key-isolation.md) | Keys are `seed::fieldId` inside a per-world Map |
| 4 | [stage-4-raster-independence.md](./stage-4-raster-independence.md) | Separate Float32Arrays; no aliasing |
| 5 | [stage-5-cache-independence.md](./stage-5-cache-independence.md) | Fresh scoped cache per world |
| 6 | [stage-6-dirty-signalling.md](./stage-6-dirty-signalling.md) | Tick bumps only owning cache; zone commits bump all live |
| 7 | [stage-7-disposal.md](./stage-7-disposal.md) | Dropping the reference disposes; WeakRef registry |
| 8 | [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Observable via tools/telemetry; year run not re-probed |
| - | [findings-and-fixes.md](./findings-and-fixes.md) | 0 Critical / 0 High / 1 Medium (NEW-1) / 3 Low |
| - | [verification.md](./verification.md) | What was checked, not checked, and how |

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: **3 confirmed, 0 corrected,
0 invalidated, 1 new** (NEW-1: module-global `lastGridTickStats` leaks per-field stats across
worlds). Verdict: original verdict "Fully functional" -> enhanced verdict "Partially functional"
because per-session observability is the audited property and one diagnostic path is not
world-scoped; raster and rollup-cache isolation itself is confirmed.

## Design docs read

`lat.md/spatial-realism.md#Grid truth`, `#Parallel determinism and caching`, `#Grid snapshots`; `lat.md/spatial-internals.md#Shards and reference close`; `lat.md/architecture.md#Run lifecycle`; root `README.md`.
