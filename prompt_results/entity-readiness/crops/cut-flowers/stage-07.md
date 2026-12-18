# Stage 7 — Growth, monitoring and the four-cut stand

**Result: fully functional.** Gates E/R/X/F/O/S/P pass.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | `get_field_status`, `get_observation`, `get_crop_guide`, `scout_field`, `manage_irrigation`. |
| Exposed / schema | Read tools phase `*`, bounded detail; no caller-supplied stage/GDD/cut-counter fields admitted. |
| Reachable | `applyPlantCompletion` creates the stand with `createCropStand` (base 5 C, upper 30 C, target 650, `yieldUnit:'bunch'`) and `flowerCutting: createFlowerCuttingState(...)` (4 cuts, four windows, `cutsThisYear:0`). |
| Handler / engine | `agronomy.ts#createAgronomySystem` → `phenology.ts#advanceCropStandTick` (the live per-day authority) → `gddForDay`, `effectiveGddForDay`, `photoperiodFactor`, `dailyQualityProduct`; `stageForStandGdd` holds flowers at `flowering` from half the per-cut GDD; `STAGE_GDD_FRACTIONS` supplies the ladder. |
| Per-cut regrowth | `applyFlowerHarvestCompletion` resets a non-final cut to `stage:'planted'`, `gddAccrued:0`, `cumulativeQuality:1`, `biologicalYieldPerAcre:0`, `soilNutrientUptakeKgHa: ZERO`, `flowerCutting.cutsThisYear+1` (lines 1627-1643); the final cut clears the stand and writes field history. |
| Night / scheduler | `advanceStoredCropQuality` decays held bunches; stand quality closes at the Night tick; flower-expiry/settlement notices via `advanceFlowerEnterpriseNight`; scheduler gates the next cut by `flowerStandHarvestReady`. |
| Persisted state / invariants | `stand.gddAccrued/qualityHistory/floweringHotDays/flowerCutting`, `predictedFloweringDay`; `state/invariants.ts#1138-1177` validates cut ledger integrity and rollover. |
| Observation / alert | `get_field_status` publishes `flowerCutting.{cutsThisYear, expectedCutsPerYear, gddToNextCut, enablingTool}` (`observe-views.ts#3395-3412`) and `predictedFloweringDay` (`#3856`), plus stage, population, water/N stress and next enabling tool. A lagging stand is visible through GDD-to-next-cut. |
| Ledger / NAV | `crop-valuation.ts#growingCropValueCents` multiplies by remaining cuts (`stand.valuation.expectedCutsPerYear`) — the standing mark tracks the cut counter. |
| Evidence | **source-verified**. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Stand advances to `flowering` on each cycle | `phenology.ts#advanceCropStandTick/#stageForStandGdd/#gddForDay/#effectiveGddForDay/#STAGE_GDD_FRACTIONS` | source-verified |
| Cut counter 1–4 persisted and observed | `flower-contract.ts#FlowerCuttingState`, `crop-completion.ts#1641`, `observe-views.ts#3398-3411` | source-verified |
| GDD-to-next-cut and flowering day shown | `observe-views.ts#3402-3409`, `#3856`, `phenology.ts#predictedFloweringDayFor` | source-verified |
| Regrows after a cut; final cut clears | `crop-completion.ts#1614-1644` | source-verified |
| Rollover replay pinned | `crop-zones.ts#assertFlowerCutRolloverReplay` (1137), called at 1277; `flowerCutCycleForYear` | source-verified |
| Remaining cuts value the stand | `crop-valuation.ts#growingCropValueCents` | source-verified |

No open finding. The prior report's "advanceStandDayWithClimate" is test-only; the
prompt's current-implementation note is confirmed — `advanceCropStandTick` is the live
authority and is the symbol used here.
