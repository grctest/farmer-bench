# Stage 07 — Growth, monitoring and the four-cut stand

## Scope

Stand advance to `flowering` each cycle, reset/regrowth after each cut, and an observation that exposes population, cut number, stage, GDD-to-next-cut, next bloom date, stress and next enabling tool.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_field_status` publishes `flowerCutting` (cutsThisYear, expectedCutsPerYear, gddToNextCut, enablingTool) and `predictedFloweringDay` |
| Reachable | pass | observation is phase `*` and always callable |
| Executed | pass | `advanceCropStandTick` runs each quarter-day from `createAgronomySystem`; `stageForStandGdd` flower override |
| Effective | partial | regrowth reset after each non-final cut works (`applyFlowerHarvestCompletion` resets `gddAccrued:0`, `stage:'planted'`, `cumulativeQuality:1`, `qualityHistory:[]`, `flowerCutting.cutsThisYear+1`) |
| Observable | **partial** | `gddToNextCut` uses `gddTarget` (650), not the flowering threshold (325) (F-06); `predictedFloweringDay` is never re-based after a cut (F-05); windows not published (F-07) |
| Settled/durable | pass | state reset and counter persisted; invariants validate the ledger |
| Repeatable | pass | cut cycle renews at year boundary via `flowerCutCycleForYear` in `advanceFieldCrop` |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `get_field_status` (and `get_zone_detail`) | source-verified |
| Schema | `flowerCutting: {cutsThisYear, expectedCutsPerYear, gddToNextCut, enablingTool}`, `predictedFloweringDay`, `predictedFloweringDay` projection `{day, assumedGddPerDay, basis, advisory}` | source-verified |
| Registration | `src/farmbench/tools/registry/observability.ts#get_field_status`; `observe-views.ts` line ~5125; `observe.ts` | source-verified |
| Availability predicate | phase `*`; field read | source-verified |
| Handler | `buildObservation` → `FieldObservation` slices | source-verified |
| Engine mutation | `advanceCropStandTick` → `gddAccrued += gdd`; `stage`; `biologicalYieldPerAcre`; `cumulativeQuality`; `advanceFieldCrop` at day 365 night | source-verified |
| Scheduler/Night caller | `src/farmbench/engine/agronomy.ts#createAgronomySystem` | source-verified |
| Persisted state/invariants | `CropStand.flowerCutting`, `gddAccrued`, `qualityHistory`; `invariants-advanced-systems.ts#flowerCutLedgerError` | source-verified |
| Observation/alert | flowering-heat + water-stress alerts; no cut-window/deadline alert (F-14) | source-verified |
| Ledger/NAV | `growingCropValueCents` multiplies the current cut value by remaining cuts; inventory lots carry value | source-verified |
| Exact symbols | `src/farmbench/engine/phenology.ts#advanceCropStandTick`, `#stageForStandGdd`, `#flowerCutCycleForYear`, `#sensitivitiesForCrop` (CROP_STRESS_WEIGHTS.cut_flowers); `src/farmbench/engine/observe-views.ts` (flowerCutting block); `src/farmbench/tools/registry/observability.ts` line 762; `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` | source-verified |

## Detail

- The stand regrows: a non-final cut resets GDD/quality and leaves `yieldPotentialPerAcre`, `plantingDay`, and `flowerCutting` (with incremented counter), so the same stand can be cut four times (or until the window/horizon ends).
- Defects: `gddToNextCut = gddTarget − gddAccrued` (at the flowering crossing 325 this reports 325, not 0) (F-06); `predictedFloweringDay` stays the original planting-based date after a cut (F-05); the field readout does not say whether the current day is inside a cut window or whether cuts are exhausted (F-07).

## Status

**Partially observable** — the stand advances and regrows; the published next-cut date/budget is wrong after cut 1. Evidence: `source-verified`; runtime not probed.
