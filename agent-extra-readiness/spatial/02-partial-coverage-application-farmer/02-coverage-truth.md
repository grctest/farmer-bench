# Stage 2 — Coverage truth

## Question

Does rasterizing a half-field pass mark only the worked cells, and is that mask carried into the application rather than discarded?

## Intended contract (docs)

`lat.md/spatial-internals.md#Coverage masks:37-41` says coverage masks prove which cells a pass actually worked and names `rasterizePasses`, `fullCoverPasses` and `workedFraction`. `lat.md/scheduler.md#Coverage and zones:13-17` says coverage masks track which cells or zones are done, enabling partial completion. `lat.md/scheduler.md#Coverage encoding and zone commits:19-23` describes the true cell-mask path, RLE fallback, and acres-exact progress. `lat.md/engine-support.md#Zones and spatial readers` says `planPlantFanout`/`planHarvestFanout` split a mixed field into per-zone outcomes.

## What works

- The rasterizer is correct in isolation: a 50 m-wide pass over a 100 m × 100 m, 10 m grid (`100` cells) newly marks exactly 50 cells, `workedFraction = 0.5` (`p02` `A2_rasterHalf`).
- A zoned order does record partial progress: `fertilise_field` with `zone_id Z-01`, `zone_acres 20`, `acres 20` on a 40-acre field produced `coverage.doneAcres = 20`, `zoneProgress {Z-01:100}`, `zones [{id:Z-01,acres:20}]`, and `doneRuns` covering a 30×30-cell square (`p02` `B_half-double.order`).
- `rasterizeOrderCoverage` is live: it is called from `advanceWorkOrder` at `src/farmbench/engine/scheduler/work-orders.ts:868` and feeds `coverage.doneRuns` (`:878-884`), so a genuine cell mask exists on the order.
- `workedFraction` is live, but only as a sanity cross-check at `work-orders.ts:876` — there its result is assigned to `impliedAcres` and immediately discarded with `void impliedAcres` (`:877`).

## What is broken or missing for an AI agent

- **The order's worked mask never reaches the application.** The settlement path is `scheduler/index.ts:447` → `newlyCompletedZones` → `applyZoneDECommit` (`crop-zone-commit.ts:90`) → `applyFertilizerToZones(..., { targetZoneIds: [zoneId] })` (`:352-360`) / `applySprayToZones(..., { targetZoneIds: [zoneId] })` (`:381-389`). It takes a zone id, never a cell mask or a worked fraction. `p02` confirms the divergence: a 20/40-acre order with `doneAcres 20` wrote a full-rate 843.2 lb/ac log to the single 40-acre zone.
- The agent has no read surface for the mask (Stage 1): no observation/tool field carries `coverage.doneRuns`, `workedFraction`, or the worked/clean cell split, so the agent cannot verify which cells a pass touched from inside the season.
- The mask is also redundant with acres math by design (`work-orders.ts:861-876` keeps `doneAcres` authoritative), so a caller that trusts `coverage.doneAcres` will still get a whole-zone deposit.

## Fix

1. Pass `coverage.doneRuns`/`workedFraction(mask)` (and real field geometry instead of the synthesized square in `coverageGridForOrder:652-665`) into `applyZoneDECommit`, then into `applyFertilizerToZones`/`applySprayToZones` as a per-zone worked share; deposit to cells in the mask, leaving `1 - workedFraction` of the zone untouched.
2. Replace `void impliedAcres` with a real invariant that fails when mask-implied acres diverge from `doneAcres` beyond one cell, so a lost mask is loud.
3. Surface `coverage.doneRuns` and `workedFraction` in `buildObservation`/`get_field_status` so an agent can confirm partial coverage before and after the pass.

## Evidence citations

`p02.out` `A2_rasterHalf` and `B_half-double.order`; `p06.out` `workedFraction` (only `work-orders.ts:876`) and `rasterizePasses` (only `:712`); `src/farmbench/engine/scheduler/work-orders.ts:652-665,688-719,860-884`; `src/farmbench/engine/crop-zone-commit.ts:90-110,352-360,381-389`; `lat.md/spatial-internals.md#Coverage masks:37-41`, `lat.md/scheduler.md#Coverage encoding and zone commits:19-23`.
