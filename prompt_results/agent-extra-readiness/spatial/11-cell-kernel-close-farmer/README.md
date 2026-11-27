# Cell-kernel-close farmer — readiness audit index

Scope: one narrow systems lens — **does the live `closeDayCell` kernel close `q_day` with product-of-quality sensitivities and a zero-GDD thermal fallback, observably, through the public tool surface in a fixed-seed 365-day realism season?** The audit ran `--seed 1` dispatcher sessions, read `get_grid_status`/`get_field_status` between `end_phase` calls, ran the mandated `grid-tick-wiring` unit suite, and added a frozen-March zero-GDD kernel probe. It does **not** audit profitability floors, nutrient tech trees, marketing, herd systems, or the farmer's home life / succession (out of scope per §5). Its purpose is to decide whether the narrower slice works end-to-end, treating every published helper, advisory-only record, and unobservable metric as suspect until a live caller and an observable effect are shown.

## Probe setup

All observed results below came from actual runs; no value was hand-authored. The default `bun` in PATH is broken, so every command prefixes `export PATH="/workspace/.tools:$PATH"`. Every probe used the unique data dir `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-11`. No live model provider was invoked. Probe scripts are kept in `/tmp/opencode/probe-spatial-11/probe-*.ts` (not in the repo) to keep artifacts small and avoid modifying code. No `src/`, `tests/`, or `lat.md/` file was edited.

Source stability: no transient parse failures occurred. Hash check at probe time: `kernels.ts fd46468b…`, `grid-tick.ts 330573dea302…` (identical to the hash recorded by the prior `05-zone-rollup-farmer` audit), `spatial-nutrients-spray-health.ts ac76cb25bf0d…`, `observability.ts d370ba805f22…`, `io.ts a0d5da51b899…`, `grid-tick-wiring.test.ts 6cd3ad7f3d10…`. `git status` could not be read because the workspace is owned by a different uid (`dubious ownership`); no git config was changed.

Probes actually executed:

| Probe | Command | Observed result |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, `finalClock.day: 2`, `stateHash: e4f7b0d0…` |
| Mandated unit suite | `bun test tests/unit/engine/grid-tick-wiring.test.ts` | **17 pass, 0 fail**, 8246 `expect()` calls (24.82 s) |
| Orientation / live session | `bun probe-a-close.ts` (seed 1, `realism_v1`, cellM 10; `createRun → createSession → invokeTool get_observation/get_field_status/get_grid_status → end_phase ×6`) | all three reads `ok/OK`; opening `hasFieldCropStand: false`, `zoneCount: 1`, zone stand `crop: null`; Night tick 2 produced `dirtyClosed: 0`, `qDayByZone: {}`, `fieldQDay: 1`, `lastNightClosed: null`; grid row keys `[fieldId, grid, liveGrid, activeOrders, dirtyZones]`, no `lastNightClosed`/`qDay` |
| Kernel math | `bun probe-b-kernel.ts` (pure functions) | `DEFAULT_SENSITIVITIES` sum **1**; `closeDayCell = 0.6471349128` = product of means (arithmetic blend `0.67`, Δ `-0.0229`); frozen-March (`gddTick:0`) close finite `0.95635` with fallback arrays vs `0` without; `qDayForCell` equal-1/6 defaults `0.62652` ≠ live `0.64713` |
| Staged crop, default cellM 10 | `bun probe-c-staged-close.ts` (seed 1, `createCropStand` staged on F-001, 9 phase advances) | Night closed 2 chunks, `lastNightClosed {yearIndex:0,day:1}`, but `qDayByZone {Z-01:0}`, `fieldQDay 0`, every `qDay` cell `0`, every accumulator zero; `get_grid_status.liveGrid` had `cellM 10`, checksum, moisture only |
| Reallocation root cause | `bun probe-d-realloc.ts` (F-001 = 200 m × 809 m, cellM 10) | `base1mCells 161800`, `estCellsFor10m 1618`, allocated `1620` cells (20×81) → `geometryMismatch: true`; grid entry `NEW` on every tick; `tickWeight[0]` reset to `1` each phase; Night `qDay[0] = 0` |
| cellM 1 contrast + settlement | `bun probe-e-cellm1-settlement.ts` (seed 1, staged crop, cellM 1, 4 phases) | accumulators persist (`plain0` 1→2→3); Night closed 52 chunks, `qDayByZone {Z-01:1}`, `fieldQDay 1`; zeroing the whole `qDay` raster left `computeNav` **21,059,643** unchanged, `computeDetailedNav` unchanged, stand `cumulativeQuality` `0.74551` unchanged |
| Fixed-seed year | `bun probe-f-season.ts` (seed 1, `realism_v1`, cellM 10, 1460 `end_phase` advances) | clock year 1/day 1/1460 ticks; **365** night stats, **16** with nonzero close; distinct `fieldQDay` `{0, 1}`; crop stand `failed`, quality `0.02`; NAV 21,134,000 → 10,707,059; `obsQDayMentions 0/4`, `gridToolQDayMentions 0`; final `lastNightClosed: null` |
| Snapshot integrity | `bun probe-g-integrity.ts` | `qDay` persisted in snapshot; tampering `1 → 1.5` left checksum `9279cd5e` unchanged and `restoreFieldGrid` did **not** throw; restored `qDay[0] = 1.5` |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about grid geometry, quality channels and the last closed day before it acts.
2. [Tick accumulation](02-tick-accumulation.md) — M/A/E/N sample feeds into six channels and the unweighted thermal fallback arrays.
3. [Night close](03-night-close.md) — a real `end_phase` and whether the kernel writes `q_day` for every dirty cropped cell exactly once.
4. [Sensitivity product](04-sensitivity-product.md) — product of channel means vs an arithmetic blend, and the default weights.
5. [Zero-GDD fallback](05-zero-gdd-fallback.md) — a frozen-March day and the unweighted thermal sum/count path.
6. [Clean-up](06-cleanup.md) — accumulator/weight zeroing and dirty-bit clearing after the close.
7. [Live versus diagnostic](07-live-versus-diagnostic.md) — live raster vs `qDayForCell`/`lastGridTickStats`, and what `get_grid_status` surfaces.
8. [Evidence and settlement](08-evidence-and-settlement.md) — whether the closed `q_day` reaches zone means, field quality and NAV in a fixed-seed year.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — a geometry mismatch makes `ensureFieldGrid` reallocate the grid every tick, so a live Night close receives empty accumulators and writes `q_day = 0` instead of the product (F1).
2. **Critical** — `isCroppedField` checks only `field.cropStand`; a seed-1 realism opening is fallow and zoned plantings stay fallow, so `closeNightChunks` ran on only **16/365** nights and `lastNightClosed` is never set in the live session (F2).
3. **High** — the closed raster has no consumer: zeroing all of `q_day` leaves `computeNav` unchanged, and neither observations nor `get_grid_status` expose `qDay` or `lastNightClosed` (F3/F4).

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/spatial-internals.md#Cell kernels`, `lat.md/spatial-internals.md#Cell nutrient and spray health`, `lat.md/spatial-realism.md#Grid truth`, `lat.md/spatial-realism.md#Grid snapshots`, `lat.md/simulation.md#Phase clock`, `lat.md/simulation.md#Tick ordering`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/engine-support.md#Zones and spatial readers`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/tools.md#Observations`, `lat.md/state-model.md#NAV views`, `lat.md/design-decisions.md#Hash order`, `lat.md/persistence-formats.md#Grid snapshots`, `lat.md/testing.md#Determinism and parallelism`, `README.md#Rulesets`.
