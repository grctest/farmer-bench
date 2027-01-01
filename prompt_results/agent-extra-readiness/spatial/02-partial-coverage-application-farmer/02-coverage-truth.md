# Coverage truth

## Scope

Does rasterizing a half-field pass mark only worked cells, and is that mask carried into the
application rather than discarded?

## What works

- **The rasterizer is exact and chunk-aware.** `rasterizePasses`
  (`src/farmbench/engine/spatial/coverage.ts`) writes `1` only into covered cells, marks the touched
  chunks dirty and returns newly worked cells. On the seed-1 40-acre field (200 × 809 cells,
  1 m grid), a half-field pass marked **81,000 / 161,800 cells → `workedFraction` 0.50062** (probe 2;
  the rounding is one odd row: 809 rows / 2 → 405).
- **The mask reaches the work order.** `advanceWorkOrder` (`scheduler/work-orders.ts:1260-1350`)
  feeds `zoneProgress` through `rasterizePasses`, encodes `doneRuns`, cross-checks
  `workedFraction(mask) * order.acres` against `doneAcres` within one cell, and stores
  `coverage.maskDetail`. Probe 2 booked order `WO-002` has `zones: [{id:'Z-01', acres:20}]`,
  `zoneProgress: {Z-01: 0}` and `coverage: {cellM: 10, doneRuns: [], doneAcres: 0}`, completing with
  `doneAcres: 20`, `committedZones: ['Z-01']`.
- **Idempotency**: `commitZone` stamps `committedZones` so replay cannot double-apply.

## What is broken or missing

- **The mask is never carried into the application.** `applyZoneDECommit`
  (`crop-zone-commit.ts:1089`) computes `zoneWorkedFraction(order, zoneId)` from
  `order.zoneProgress[zoneId] / 100`, not from `order.coverage.doneRuns`. Every deposit helper
  (`applyFertilizerToZones`, `applySprayToZones`, `applyManureToZones`) is fed this fraction, and the
  grid delta path (`queueZoneRasterDeltas` → `grid-tick.applyZoneCommitDeltas`) writes **whole zone
  strips** (`zoneStripsForField`), not the mask cells. The fine mask is therefore persisted and
  audited but discarded as a settlement input.
- **Live `workedFraction` is always 1.** `applyZoneDECommit` is only called for `newlyCompletedZones`
  (when `zoneProgress` reaches 100). Probe 2's live Z-01 pass logs `workedFraction: 1`, `ratePerAcre:
  250`. So `coverageCappedRate` cannot cap a live partial pass; a half-worked *zone* deposits nothing
  at all, and a half-worked *field* is only expressible by targeting one of several zones.
- **The mask is not observable.** No tool publishes `doneRuns`; `WorkOrderObservation` carries only
  `coverageNote` (`mapState`) and `zoneProgress`. Probe 2 `observation.hasDoneRuns = false`,
  `hasWorkedFraction = false`.

## Evidence

- `runtime-probed`: `probes/probe-02-coverage-truth.seed1.ts` / `.out`
- `source-verified`: `src/farmbench/engine/spatial/coverage.ts#rasterizePasses`,
  `#workedFraction`; `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`,
  `#commitZone`, `#workOrderCoverageNote`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`,
  `#zoneWorkedFraction`, `#queueZoneRasterDeltas`; `src/farmbench/engine/spatial/grid-tick.ts#applyZoneCommitDeltas`
- `doc-verified`: `lat.md/spatial-internals.md#Coverage masks`,
  `lat.md/spatial-internals.md#Cell nutrient and spray health`,
  `lat.md/scheduler.md#Coverage and zones`

## Outcome

**Partially wired.** Coverage truth is rasterized and validated correctly, but the mask is not
consumed by application or grid settlement and is not observable; an agent cannot make or verify a
sub-zone half-field pass.

**Post-implementation (2026-12-31): fixed.** `zoneWorkedFraction` reads the persisted `doneRuns`
mask, every zone commit passes it to the kernels and raster deltas, and `applyZoneCommitDeltas`
lands only on the worked share with the worked cells carrying the full rate. `get_work_orders`
publishes `workedFraction`, `coverageRuns`, `coverageNote` and `coverageInvariants` — test +
probe 2.

