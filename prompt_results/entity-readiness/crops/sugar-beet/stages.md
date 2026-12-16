# sugar_beet - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass. `CROP_IDS` includes `sugar_beet`; root flag and coop/contract
membership at `timing-curves.ts#CONTRACT_GATED_CROPS` and
`catalog/crops.ts#SPECIALTY_CROP_IDS`. Finding SBt-01 (Low): provenance estimate/low.

## Stage 2 - Site and soil
All gates pass. Soil/pH/trafficability/stone at `soil-grading.ts`, `soil.ts`;
rotation interval 3 and plow obligation via
`src/farmbench/engine/field-history.ts#PLOW_OBLIGATION_HISTORY_MARKERS`.

## Stage 3 - Nutrition
All gates pass. 150 lb/ac reference; late-N depression of sugar is modelled inside
`src/farmbench/engine/crop-quality.ts#sugarBeetQuality` from soil nitrogen;
uptake/export at `crop-nutrients.ts#applyCropNutrientUptake`,
`#settleCropNutrientsAtHarvest`.

## Stage 4 - Weather and climate
All gates pass. `src/farmbench/engine/yield.ts#WATER_STRESS_KY` sugar_beet entry;
frost/kill at `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`;
clamp condition multipliers at `src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`.

## Stage 5 - Management practices
All gates pass. Machine scope enforced for harvest/forage by
`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`.

## Stage 6 - Planting calendar
All gates pass. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`;
4 C gate; non-RMA day 130 (`#NON_RMA_FINAL_PLANTING_DAYS`).

## Stage 7 - Growth and monitoring
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`.

## Stage 8 - Harvest timing
All gates pass. `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`;
quality readout available before the lift.

## Stage 9 - Harvest execution and grading
All gates pass. `src/farmbench/engine/crop-quality.ts#sugarBeetQuality` derives
sugar/tare/value factor from state; the lot persists them.

## Stage 10 - Sale economics
Gates: E/R/X/F/O/S pass; P partial.

| Claim | Source symbol | Class |
|---|---|---|
| Settled-truth pricing | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Value factor above 1 can raise payable | `src/farmbench/engine/market-sale-paths.ts` (capped at 1.2) | source-verified |
| Coop delivery of tonne lots | `src/farmbench/tools/registry/markets.ts` (`send_to_processing` path) | not verified at outlet level |

Finding SBt-02 (Medium): tonne-lot cooperative delivery was not traced to a live outlet in this audit; the price authority exists but the settlement route needs an explicit test.

## Stage 11 - Storage / clamp
Gates: E/R/X/F/O pass; S partial.

| Claim | Source symbol | Class |
|---|---|---|
| Clamp rot by protection condition | `src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` | source-verified |
| Holding days from the root profile | `src/farmbench/engine/crop-quality.ts#rootHoldingDays` | source-verified |
| 10-30 day clamp window is not a dedicated clock | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | source-verified |

Finding SBt-03 (Medium): the 10-30 day clamp holds through generic root-lot holding
(14-day fallback when unpublished), not a sugar-beet-specific clamp clock.

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed sugar-beet run executed;
the 35 t x 4,800c reference is a paper gross.
