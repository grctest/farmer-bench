# Verification — dry bean

Run identity is recorded in `README.md` (seed 1, repeats 2/3; ruleset `standard` as requested with the source note that the engine resolves the sole `realism_v1`; standard opening; observability full; livestock detail herd; perturbation baseline; difficulty standard; stance pragmatist; 365-day horizon, 730-day reasoning for rotation/year-boundary). **No runtime probe was authorized or performed.**

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior reports only).

## Source-derived checks

| # | Check | Method | Result | Evidence |
|---|---|---|---|---|
| 1 | Dry-bean identity and calendar | committed-artifact | PASS | `src/farmbench/catalog/data/crops/dry_bean.json`: 1,100 GDD at 10/30 °C, plant May 15–Jun 20 (opt May 25–Jun 5), harvest Sep 20–Oct 20, 2,000 lb/ac, 35 ¢/lb, 105,000 seeds/ac, 0.875 final stand, N reference 40, `flags: [storage_sensitive]`. |
| 2 | Grain-handling profile | committed-artifact | PASS | `src/farmbench/catalog/data/grain-handling.json`: dry bean 60 lb/bu test weight, safe storage 15 %, severe 22 %, drying gate 18 %, short-term holding 48–96 h, drying air note "below 35 C". |
| 3 | Planting timing reaches the stand | source-verified | PASS | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` prices `PLANTING_SLOPES.dry_bean` (optimum run day 150, 10 °C soil gate, 0.007/day late) and `#finalPlantingCoverage` → `FINAL_PLANTING_VOID_FACTOR` (0.7). Note: dry bean is **not** in `CALIBRATED_PLANTING_WINDOWS`, so `calibratedPlantingYieldFactor` is not its path. |
| 4 | Soil gate | source-verified | PARTIAL | Whole-field path prices it through `germinationFactor` (warn-and-book); the zoned path warns `cold_seedbed` in `src/farmbench/engine/crop-zones.ts#validateZonePlant`. It does not hard-refuse planting. |
| 5 | Crusting | source-verified | PASS | Opening soil texture is `loam` (`src/farmbench/engine/scenario.ts#startingSoil`), which is in `CRUSTING_EMERGENCE.affectedSoils`; `src/farmbench/engine/crop-zones.ts#cropWeatherStress` writes `crustLossFraction`. |
| 6 | Replant trigger | source-verified | PARTIAL | `REPLANT_TRIGGERS` has no `dry_bean` row, so `replantRecommended` never comes from crusting; a failed stand can still be replanted with `replant: true` (`src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`). |
| 7 | Frost kill | source-verified | PASS | `FROST_CROP_HARDINESS_C.dry_bean = 2` (`src/farmbench/engine/weather.ts`) feeds `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`. |
| 8 | Flowering heat | source-verified | N/A | `FLOWERING_HEAT_RULES` has no `dry_bean` row; heat is neutral for this crop. |
| 9 | Zoned vs whole-field unit | source-verified | **FAIL (F1)** | `src/farmbench/engine/crop-zones.ts#plantZone`: `yieldUnit: input.yieldUnit ?? 'bu'`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` uses the catalog `lb`. |
| 10 | Weight-lot conversion | source-verified | **FAIL (F1)** | `src/farmbench/engine/crop-quality.ts#isOilseedWeightLot` only accepts oilseed-class lots; dry bean is `grain`, so a `lb` dry-bean lot is refused by `store_grain` (`NON_GRAIN_STORAGE_PROFILE`), `dry_batch` (`NON_GRAIN_LOT`), `haul_load`, `deliver_to_coop` and skipped by Night shrink (`src/farmbench/engine/market-system.ts#createMarketSystem`). |
| 11 | Per-bushel charges on the inflated zoned count | source-verified | **FAIL (F1)** | `src/farmbench/tools/registry/logistics.ts#settleElevator` → `elevatorDryingFeeCents(quantity, moisturePct, dryingGate, 8)`. |
| 12 | Wet-holding clock at harvest | source-verified | PASS | `src/farmbench/engine/crop-completion-harvest.ts#withWetHoldingClockAtHarvest` (safe max 15 %, 48 h). |
| 13 | Wet clock advances | source-verified | PASS | `src/farmbench/engine/market-system.ts` calls `#advanceWetHoldingClocks` every tick with the phase window hours. |
| 14 | Wet-bin Night shrink | source-verified | PARTIAL | `#grainNightShrinkLoss` prices the clock, but only for `bu`/oilseed lots; `lb` dry-bean lots are skipped by the `grainLot`/`oilseedLot` guard. |
| 15 | Silo-heating notice and loss | source-verified | PARTIAL | Inline `#siloHeatingRisk` in `market-system.ts` with a posted heating loss, only in the `bu`/oilseed branch; `get_storage_status` shows risk for every lot through `src/farmbench/engine/drying.ts#grainStorageRiskReadout`. |
| 16 | Bin mixing | source-verified | **Not reachable for dry bean** | `#binMixingSpoilageShare` is live in `#grainNightShrinkLoss`, but a dry-bean lot cannot be co-stored (check 10) and the opening field's ~80,000-bu zoned crop exceeds the 1,000-bu bin. |
| 17 | `storage_sensitive` is live (not just a flag) | source-verified | PARTIAL | `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` (1.25) in `#grainNightShrinkLoss` and 1.5× grade days in `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; both only on lots that enter the grain/stored paths. |
| 18 | Pod shatter, whole-field | source-derived | **FAIL (F2)** | `src/farmbench/engine/crop-quality.ts#dryBeanPodShatterLb`: `acres` is only checked `> 0`; `raw = min(400, past × 12)`; `past` uses `harvestDay` (year-relative `clock.day`). |
| 19 | Pod shatter, zoned | source-verified | **FAIL (F2)** | `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` prices only canola shatter and sunflower bird damage. |
| 20 | Standing shatter | source-verified | PARTIAL | `src/farmbench/engine/phenology.ts#advanceCropStandTick` writes `stand.shatterPct` from `#standingShatterPct`; the only reader is `src/farmbench/engine/observe-alerts.ts`. No settlement consumes it. |
| 21 | Harvest-window parity | source-verified | **FAIL (F7)** | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` checks the `date_range` window only after the zoned branch returns. |
| 22 | Unharvested field memory | source-verified | **FAIL (F3)** | `src/farmbench/engine/field-history.ts#hasUnharvestedHistoryMarker` needs `yieldPerAcre === undefined`; all writers pass a number (`#withFieldHistory`, `#withFieldHistoryOncePerCropYear`, `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear`, cover termination, flower final cut). |
| 23 | Sclerotinia pressure | source-verified | PASS | `dry_bean_sclerotinia` exists in `src/farmbench/engine/pests.ts#PEST_PROFILES` and is not flagged `provisional`, so `#profileForCropState` selects it in `src/farmbench/engine/crop-zones.ts#cropWeatherStress`; pressure feeds head-rot and spray-window alerts and `#sclerotiniaHarvestSettlement` grades the lot. |
| 24 | Sclerotinia rotation spread | source-verified | PASS | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` maps sunflower and dry bean to `sclerotinia`; `#rotationPathogenPressure` is multiplied into `managementQuality` in `src/farmbench/engine/agronomy.ts`. |
| 25 | Sclerotinia profile provenance | source-verified | **FAIL (F9)** | The profile's comment says "Provisional loss/efficacy band", but `provisional: true` is absent, so it is treated as settlement-grade and not disclosed provisional. |
| 26 | `harvestQualityOverlay` Sclerotinia branch | source-verified | **FAIL (F8)** | The branch requires `input.sclerotiniaPressure`; neither `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` nor `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` supplies it. |
| 27 | Splits / foreign material evidence | source-verified | **FAIL (F5)** | `lot.splitsPct`/`lot.foreignMaterialPct` are read in `src/farmbench/engine/market-sale-paths.ts#lotQualityPricingInputs` and `src/farmbench/engine/crop-quality.ts#cropQualityRefusal`; no writer exists anywhere in `src/farmbench`. |
| 28 | Extreme-moisture refusal | source-verified | PASS | `DRY_BEAN_SEVERE_MOISTURE_PCT` = 22 is applied in `#cropQualityRefusal` (`zeroPayable: true`) and reaches `settledLotPriceCents` at every cash outlet. |
| 29 | Mycotoxin sample cap | source-verified | PASS | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` and `#effectiveGradeForLot` cap at `sample` at index 50 at every outlet. It is a cap, not a refusal. |
| 30 | Persisted refusal reason | source-verified | **FAIL (F6)** | `src/farmbench/engine/market-sale-paths.ts#withPersistedRefusalReason` has no caller; `effectiveGradeForLot` and `#lotGradeHoldQuarantineBlock` read a field nothing writes. |
| 31 | Caller price/grade cannot upgrade | source-verified | PASS | Sale handlers ignore/echo caller price keys; `settledLotPriceCents` reads lot state only. |
| 32 | Contract fallback | source-verified | PASS | `CONTRACT_DISCOUNTED_CROPS` includes `dry_bean`; `#contractSettlementMode` → `CONTRACT_FALLBACK_FACTOR` 0.8 at harvest (`src/farmbench/engine/crop-completion-harvest.ts`). |
| 33 | Coop outlet reachability | source-verified | PARTIAL | `deliver_to_coop` accepts only `bu` lots (`src/farmbench/tools/registry/community.ts`); `sell_direct` refuses the `coop` channel type. |
| 34 | Elevator outlet reachability | source-verified | PARTIAL | `haul_load` accepts only `bu` lots (`src/farmbench/tools/registry/logistics.ts`). |
| 35 | Dryer temperature authority | source-verified | **FAIL (F4)** | `src/farmbench/engine/drying.ts#effectiveDryingAirTempC` returns 60 °C when unset; no handler writes `state.dryer.airTemperatureC`; `state.dryer` is never created by an opening or purchase. |
| 36 | Night dryer heat authority | source-verified | **FAIL (F4)** | `src/farmbench/engine/automation-effects.ts#settleNightDriedLot` uses generic `#heatDamageShare` (60 °C ceiling), not `#cropHeatDamageShare`; `#autoGrainDrying` calls `planDryerBatch` with no crop/temperature options. |
| 37 | Heat-damage recovery is bounded | source-verified | PASS | `src/farmbench/engine/storage-logistics.ts#clampDryBeanHeatRecovery` keeps the maximum share and at least a 0.1 residual; `dryGrainLot` keeps `heat_damaged`. |
| 38 | Aeration recovery | source-verified | PASS | `src/farmbench/engine/drying.ts#aerateGrainLot` is exposed by `manage_storage action: aerate`, bounded to 24 h and 0.1 exchange/h, charges fan cost, and clears the wet clock at ≤15 %. |
| 39 | Once-only dryer postings | source-verified | PASS | `dryerBatchOnceKey` / `dryerBatchFeeOnceKey` in `src/farmbench/engine/drying.ts`, checked by `src/farmbench/tools/registry/storage.ts#dryBatch` and the Night controller. |
| 40 | Elevator once-only posting | source-verified | PASS | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, `#persistElevatorSettlement`, `#settlementCashReconciliation`. |
| 41 | Night storage/heating loss once-only | source-verified | PARTIAL | `src/farmbench/engine/market-system.ts#postMarketRealizedLoss` has no ledger once key; it relies on one Night pass per clock and deterministic replay. |
| 42 | Year-boundary persistence | source-verified | PASS (F3 excepted) | `src/farmbench/engine/clock.ts#advancePhase` only increments; annual stands are not cleared (`src/farmbench/engine/crop-completion.ts#advanceFieldCrop` clears only expired perennials). Lots, grades, heat shares, batches, receivables and liabilities persist. |
| 43 | Dead helper | source-verified | **FAIL (F10)** | `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` has no production caller (only a comment); the live path calls `#siloHeatingRisk` inline. |
| 44 | Deadline literal | source-verified | **FAIL (F10)** | `DRY_BEAN_SHATTER_DEADLINE_DAY = 234` is a bare run-day literal; it equals Oct 20 on the March-based calendar but is not derived from it. |
| 45 | Final-planting vs catalog window | source-verified | **FAIL (F10)** | `FINAL_PLANTING_DAYS.dry_bean = 170` (Jun 19) while the catalog window ends Jun 20, so a Jun 20 planting is in-window but uninsured. |
| 46 | Alert contract fields | source-verified | **FAIL (F11)** | `WET_HOLDING_LIMIT` has no `enablingTool`; `crop:bean_shatter` and `crop:head_rot` have no `deadlineDay`. |

## Source-derived arithmetic (illustrative, not runtime)

- Maximum gross crop value: 2,000 lb/ac × 35 ¢/lb = 70,000 ¢/ac ($700/ac); 40 ac = 2,800,000 ¢ ($28,000).
- Bushel-equivalent at the published 60 lb/bu: 2,000/60 = 33.33 bu/ac; 40 ac = 1,333.3 bu.
- Zoned stand quantity: 2,000 × 40 = 80,000 units labelled `bu` → 60× the physical bushel count (F1).
- Elevator drying fee on the zoned lot at 20 % moisture (gate 18): 2 points × 8 ¢ × 80,000 = 1,280,000 ¢ ($12,800) versus 192,000/60 ≈ 21,333 ¢ ($213) on the physical bushels. At 22 %: 4 × 8 × 80,000 = 2,560,000 ¢ ($25,600) versus $427.
- Pod shatter cap: 400 lb over 40 ac = 10 lb/ac = 0.5 % of a 2,000 lb/ac crop (F2).
- Mycotoxin example: 18 % moisture, 20 °C, 48 h: (18−14) × (20−10) × 48 × 0.02 = 38.4 (< 50, not sample); 22 % moisture, 20 °C, 48 h: 8 × 10 × 48 × 0.02 = 76.8 → sample.
- Heat share example: 22 % → 15 % over 2 drying hours at 60 °C: (60−35)/40 × ((22−15)/10 + 0.5) × 2 × 0.05 = 0.075 (F4).

## Replay and year-boundary assertions (not run)

These are the checks that would be run only under explicit operator authorization:

1. Plant dry bean, skip harvest past day 234, roll to year 2: assert the `unharvested_dry_bean` marker exists and the successor planting fitness is `< 1`. Source says it **fails** today (F3).
2. Harvest year 2 before day 234 after skipping year 1: assert pod shatter is not reset to zero. Source says it **fails** today (F2).
3. Harvest the same 40 acres on a zoned and an unzoned field: assert equal revenue and equal physical bushels after 60 lb/bu conversion, and that both lots are accepted by bins/dryer/haul/coop/elevator. Source says it **fails** today (F1).
4. `dry_batch` a wet dry-bean lot with no dryer setting: assert `dryingTempC` is capped at 35 (or a pre-batch refusal names the ceiling). Source says it **fails** today (F4).
5. Create a lot with 12 % splits and 8 % foreign material and sell it at spot, food hub and coop: assert `CROP_QUALITY_REFUSED` everywhere. Source says the evidence **cannot be produced** today (F5).
6. Refuse a lot at sale, then pledge it: assert collateral value 0. Source says it **fails** today (F6).
7. Replay the same seed twice and compare terminal hashes; snapshot round-trip at a year boundary. Not run.
8. 730-day dry bean → sunflower → dry bean rotation with Night-close invariants. Not run.

## Explicit non-re-probed statements

- No dispatcher success is asserted. Every "works" statement above is a source-derived reachability claim, not an executed call.
- No test, lint, typecheck, `lat check`, full check or live provider was run; no probe was authorized.
- Seeds 2/3 and the 730-day horizon were not executed.
- Economic figures are catalog inputs and source-derived illustrations, not realized outcomes.
- Prior `verification.md` content was treated as historical only and replaced by this document; its unharvested-marker and 45 °C assertions were re-checked against source and are recorded above as failing (F3/F4).

## Coverage

Read directly for this audit: the dry-bean catalog row and grain-handling profile; `lat.md` pages for crops, crop operations, tool catalog, tool plumbing, tools, tool domains, scheduler, marketing channels, events/markets, weather, engine support, precision agronomy, compliance/trade, scoring, invariants, state model, finance-night, finance, architecture, simulation, design decisions, glossary, provenance/integrity, persistence, catalog, agent memory, land/water and machinery/labor (long pages were read through their dry-bean-relevant sections and searched for dry-bean terms); root `README.md` and `CHANGELOG.md`; and the source files named throughout this document. Large UI pages (`web-client`, `operator-dashboard`) were not read line-by-line because they carry no dry-bean settlement authority.
