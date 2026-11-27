# Rollup-cache-coherence farmer — readiness audit index

Scope: one narrow systems lens — **are zone rollup means invalidated on every dirty tick so a cell change reaches field quality and NAV?** The audit adopts a fixed-seed (`--seed 1`) agent persona, warms the cached zone mean, forces a cell change through a real tick, re-reads, and follows the value into the field rollup, observation, NAV, and a full 365-day season. It does not audit broad profitability, herd valuation, sharded parity, market channels, or the farmer's home life. Farm mechanics under `standard` are out of scope except where coherence changes them.

## Probe setup

All observed results below come from actual runs with `export PATH="/workspace/.tools:$PATH"` (workspace `bun` is broken; working version is 1.4.4) and `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-16`. No live model provider was invoked. The `parallel-bench` probe writes to `realism/bench/**`, which does not exist in the workspace tree, so the tree was mirrored to `/tmp/opencode/probe-spatial-16/mirror` (src/, scripts/, package.json, tsconfig.json, bun.lock copied; node_modules symlinked; `realism/bench/` created) and the bench was run there. Probe scripts were placed in `/tmp/opencode/probe-spatial-16/`; `src/`, `tests/`, and `lat.md/` were not modified.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Toolchain | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, `stateHash: e4f7b0d0…` |
| Cache unit tests | `bun test tests/unit/parallel-rollup-cache.test.ts` | 6 pass / 0 fail, 25 expect calls (6 tests) |
| Parallel bench | `bun scripts/bench/parallel-bench.ts --seed 1 --ticks 2 --json realism/bench/bench.json` (mirror) | `determinism 0/1/2/4/8 identical: true` (hash `a5888f60`), realism p95 `0.392ms <= 500`; bench imports no rollup-cache symbol |
| Orientation / warm / dirty / re-read | `/tmp/opencode/probe-spatial-16/cache-coherence-probe.ts` (createRun `realism_v1` → createSession → `get_field_status`, `get_grid_status` ×2 → mutate raster + `end_phase` → re-read → telemetry) | `get_field_status` leaves cache stats unchanged; `get_grid_status` world cache misses once (`misses:1`) then hits (`hits:1`) at version 1; dirty tick bumps world version 1→2 and clears entries; re-read recomputes `zoneMoistureMm` (139.379 → 139.054); final world cache version 12/bumps 12 while global cache and telemetry stay version 0/bumps 0 |
| Full season | `/tmp/opencode/probe-spatial-16/season-probe.ts` (seed 1, 1460 phases, `plant_field` zone corn) | clock `yearIndex:1, day:1, ticks:1460`; 365 night closes, all `fieldQDay: 1`, `byZone: {}`, `dirtyClosed: 0`; observation mentions qDay 0/13; world cache version 1095/bumps 1095, global cache version 1 (`zone-commits:1`), telemetry mirrors global |
| Plant-path contrast | `/tmp/opencode/probe-spatial-16/plant-path-probe.ts` (zone vs field plant, 40 phases) | both paths leave `field.cropStand: null` while `zone.cropStand` reaches `emergence`; 10 nights each, `closedSum: 0`, `byZoneNights: 0`, `fieldQDay: [1]` |
| Phase detail | `/tmp/opencode/probe-spatial-16/phase-detail-probe.ts` (12 phases) | `dirtyBefore: 2` on every phase, `dirtyClosed: 0` at every night, `fieldQDay: 1`, `byZone: {}` |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about zone means, cache version and field quality before it acts.
2. [Warm the cache](02-warm-the-cache.md) — cached entry point, miss-then-hit behavior, and which tool actually warms it.
3. [Dirty tick](03-dirty-tick.md) — cell change, version bump, and entry clearing on a real tick.
4. [Re-read](04-reread.md) — whether the next read recomputes instead of returning a stale value.
5. [Field quality](05-field-quality.md) — `qDayRollup`, acres weighting, and whether the changed mean reaches it.
6. [NAV](06-nav.md) — whether quality reaches scoring and a decision-affecting NAV.
7. [Live callers](07-live-callers.md) — cached entry point vs direct `qDayRollup`/`zoneMean` readers, and published helpers without callers.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence, cache stats, and settlement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `isCroppedField` checks only `field.cropStand`; zone-planted realism fields never set it, so `closeNightChunks` never runs and `qDayRollup` sees empty zones on all 365 seed-1 nights (`fieldQDay: 1`).
2. **Critical** — `qDayRollup`'s only consumer is `lastGridTickStats()`, read solely by tests; no observation, NAV, or tool path consumes field quality, so even a correct rollup could not change a decision.
3. **High** — telemetry reports `rollupCacheStats(globalRollupCache)` while tools read `session.gridWorld.rollupCache`; after 1460 ticks the agent-facing cache version is 1 vs the live memo's 1095.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` concern files plus root `README.md` (tests, plans, deferred, and `.cache` excluded). Primary anchors: `lat.md/spatial-realism.md#Parallel determinism and caching`, `lat.md/spatial-realism.md#Grid truth`, `lat.md/spatial-internals.md#Cell kernels`, `lat.md/spatial-internals.md#Cell nutrient and spray health`, `lat.md/engine-support.md#Zones and spatial readers`, `lat.md/engine-support.md#Zone commits and spatial health`, `lat.md/design-decisions.md#Resource discipline`, `lat.md/design-decisions.md#Realism behind data presence`, `lat.md/simulation.md#Tick ordering`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tools.md#Observations`, `lat.md/runner-internals.md#Session snapshots and perturbation`, `lat.md/state-model.md#NAV views`, `lat.md/architecture.md#Rulesets and comparability`.
