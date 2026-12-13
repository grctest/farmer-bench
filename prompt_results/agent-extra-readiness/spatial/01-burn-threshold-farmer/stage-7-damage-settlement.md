# Stage 7 — Damage settlement

Question: does a burned or spray-damaged cell reduce `qDayRollup` quality, yield or NAV in the same seeded run?

## What works (the grid quality chain)

1. M/A/E: `updateDirtyChunks` samples per cell `waterQuality`, `nutrientQuality` (from `nutrientCellTick`, which includes burn), `thermalQuality`, `pestQuality`, `physicalQuality` (hail and `damage01`), `managementQuality` and accumulates them with `accumulateQualityTick` (`grid-tick.ts:850-925`).
2. Night: `closeNightChunks` closes each dirty cell with `closeDayCell` and rolls up `qDayRollup` by zone and acres-weighted field mean (`grid-tick.ts:1070`).
3. State seam: `qualityFields[field.id] = { qDay, qDayByZone, ... }` → `state.gridQuality` (`grid-tick.ts:1355-1362`).
4. Settlement: `gridQualityFactorFor` (`grid-tick.ts:232-247`) multiplies `cumulativeQuality` and `biologicalYieldPerAcre` at whole-field harvest (`src/farmbench/engine/crop-completion-harvest.ts:426-440`) and flower-cut harvest (`src/farmbench/engine/crop-completion.ts:1412-1425`).
5. NAV: `zoneCropValues` (`src/farmbench/engine/realism/zone-nav.ts#zoneCropValues`) multiplies zone crop value by `qDayByZone` and is consumed by `cropAssetValues` in `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1498-1505`).

So a burned cell *can* reduce qDay, yield and NAV. The chain is real.

## What is broken

- The burn that reaches that chain can only come from opening soil N and uptake, never from an agent application: fertilizer writes `zoneSoils`, not the raster (`crop-zone-commit.ts#writeZonePlots`), and the rasters are seeded once (`grid-tick.ts:356,481`).
- Spray damage never reaches it: `layers.sprayDeposit` is only ever written from its own prior value (`grid-tick.ts:856-863`), and zone `sprayDamage` is not in `qDay` or `gridQuality`.
- `qDayForCell` (the documented per-cell close) is dead; the live close is `closeDayCell` (`spatial/kernels.ts#closeDayCell`). The two must not drift.
- `qDayRollup` averages over all zone cells. Cells never worked keep `qDay` at its initial 1 (`layers.ts:129`), so a damaged half-zone is averaged with a pristine half and its penalty is halved. The denominator is the zone footprint, not worked area.

## What is correct

The acres weighting across zones is correct (`weightedQualitySum / totalZoneAcres`, default 1 for empty input), and sensitivities are validated to sum to 1 in `closeDayCell`/`qDayForCell`.

## Assessment

Settlement plumbing works; the damage inputs that the lens cares about do not reach it. NAV movement from a burn cannot be demonstrated from an agent application in the current source.

Runtime behavior: **not re-probed**.
