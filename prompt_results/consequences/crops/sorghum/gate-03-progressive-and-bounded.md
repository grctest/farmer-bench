# Gate 3 — Progressive and bounded

> Required proof: frost, drought, disease, moisture and spoilage losses worsen with exposure under
> clamps and integer settlement.

**Verdict: Pass for frost, drought, heat, moisture and spoilage; Partial for disease (no sorghum pest/disease profile).**
Run identity: seed 1, `realism_v1`, 365 days, `full`/`individual` resolved, `baseline`/`standard`/`pragmatist`. Runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `spray_field`, `harvest_field`, `manage_storage` (`dry_batch`, `aerate`, `bin_prep_status`), `sell_spot`, plus the passive Night tick. |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`. |
| Handler | Field-work and storage handlers (Gate 1). |
| Engine mutation | Daily quality product and storage shrink write persisted stand/lot fields. |
| Scheduler/Night caller | `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/market-system.ts#createMarketSystem` (Night storage pass); `src/farmbench/engine/finance-system.ts#createFinanceSystem` (Night settlement). |
| Persisted state | `qualityHistory`, `cumulativeQuality`, `dailyQuality`, `biologicalYieldPerAcre`, `shatterPct`, lot `quantity`/`grade`/`valueCents`/`storageQuality`/`wetHoldingHours`, notices, ledger. |
| Observation/alert | `crop:water_stress`, `crop:frost`, `crop:lodging`, standing-shatter alert, `SILO_HEATING`, `WET_HOLDING_SPOILAGE`, storage risk readout. |
| Recovery action | Drying/aeration/bait, replant, harvest, disposal. |
| Buyer/disposal gate | Grade ladder + `settledLotPriceCents`; severe-moisture gate at 18%. |
| Ledger/NAV settlement | Night shrink postings (losses/inventory), sale settlement, NAV via `#computeNav`. |
| Exact source symbols | `src/farmbench/engine/phenology.ts#dailyQualityProduct`, `#seasonQualityIndex`; `src/farmbench/engine/yield.ts#etDeficitYieldFactor`; `src/farmbench/engine/timing-curves.ts#frostKillFactor`, `#floweringHeatYieldFactor`, `#shatterLossFactor`, `#standingShatterPct`; `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `#grainNightShrinkLoss`; `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`. |
| Evidence class | source-verified. |

## Progressive response and bounds

| Exposure | Progression | Clamp / integer rule | Evidence |
|---|---|---|---|
| Drought (sorghum Ky 0.65) | `1 − 0.65·(1−ETa/ETm)` falls linearly as ET ratio falls; used every tick in the geometric quality product | floored at 0 (`etDeficitYieldFactor`); quality channels clamped to 0..1 | source-verified |
| Drought vs corn | corn overall 1.3, VT_R1 1.5, R2_R5 0.8, V6_V12 0.4; sorghum 0.65 at every stage | At V6–V12 corn (0.4) loses *less* than sorghum (0.65); at flowering corn (1.5) loses more. The "hedge" is stage-dependent. | source-verified |
| Shared soil-water term | `etWaterQualityFactor` returns `min(legacyWaterQuality, KyFactor)` where `legacyWaterQuality = 1 − waterStress(soil)` | Below ~0.35 available water the crop-independent legacy term can dominate and mask the 0.65 vs 1.3 difference | source-verified |
| Frost | `frostKillFactor` ramps from 1 to 0 over 2.2 °C below the 0 °C default hardiness (tender slope) | grade factor in 0..1; stand becomes `failed` at ≤ 0 | source-verified |
| Heat | flowering loss 3%/hot day above 38 °C (midpoint of 2–4%), lethal at 42 °C | factor floored at 0; GDD caps tMax at 38 °C (`gddForDay`) | source-verified |
| Post-maturity shatter | `standingShatterPct(daysStanding)` persists on the stand each Night | monotone max of prior and new value; harvest's own `shatterLossFactor` floors at 0 | source-verified |
| Harvest moisture | wet above 13.5% adds 0.4 loss points/point, delay adds 0.3/day | total loss clamped to 100% (`#moistureCoupledHarvestLossPct`) | source-verified |
| Wet holding | `advanceWetHoldingClocks` adds elapsed hours each Night | hours grow without a cap, but `mycotoxinRiskIndex` caps at 100 and `siloHeatingRisk` is a boolean | source-verified |
| Storage shrink | `grainNightShrinkLoss` applies `storage_sensitive` 1.25×; grade aging applies 1.5× | loss rounded to whole bushels each Night; cumulative `storageLossPct` capped at 0.95; zero-quantity lots dropped in `#advanceStoredCropQuality` | source-verified |
| Mycotoxin | index rises with wetness × warmth × hours × profile coefficient (sorghum coefficient ≈ 0.0222 vs corn 0.02 because safe max is 13.5% vs 15%) | capped at 100; at 50 the lot is capped to `sample` at every outlet | source-verified |
| Disease | **No sorghum profile** in `src/farmbench/engine/pests.ts#PEST_PROFILES`, so `#profileForCropState('sorghum', …)` is undefined, `src/farmbench/engine/crop-zones.ts` infectionPressure is 0, and harvest has no sorghum disease branch | generic daily pest quality still applies (floor 0.55) but cannot be treated or scouted against a profile | source-verified; see `findings-and-fixes.md` F1 |

No path was found where a loss is double-applied to the same persisted quantity: the harvest moisture loss is applied once to harvested yield, the storage shrink once per Night to the lot, and the sale grade once in `settledLotPriceCents`.
