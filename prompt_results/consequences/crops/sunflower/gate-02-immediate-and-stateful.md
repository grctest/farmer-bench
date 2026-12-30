# Gate 2 — Immediate and stateful

Re-verified against the current checkout on the audit date. **Verdict: Fully functional (source-verified).**

The first effect of each trigger is a persisted mutation in pounds-based
accounting: stand quality/GDD, infection pressure, weed seedbank, compaction,
lot quantities/grades/moisture, or wet-holding clocks.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | Same field-work, storage, apiary and market tools as Gate 1. |
| Registration & availability predicate | `registry.ts#TOOL_REGISTRY`; phase gates applied by `isToolAvailableInPhase`. |
| Handler | `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry/storage.ts`, `registry/market-channels.ts`. |
| Engine mutation | `crop-completion.ts#applyPlantCompletion` builds `createCropStand`; `engine/agronomy.ts` mutates `field.cropStand`, `field.soil`, `field.weedSeedbank`, `field.compaction`; `crop-completion-harvest.ts#applyHarvestCompletion` mutates inventory. |
| Scheduler / Night caller | `engine/tick.ts#runTick`; `engine/systems.ts#createStandardSystems`; `engine/market-system.ts` Night shrink. |
| Persisted state | `field.cropStand.gddAccrued`, `stage`, `cumulativeQuality`, `qualityHistory[]`, `infectionPressure`, `leafWetnessHours`, `shatterPct`, `birdDamagePct`; `field.soil`, `field.weedSeedbank`, `field.compaction`; lot `quantity`, `grade`, `moisturePct`, `valueCents`, `birdDamagePct`, `storageQuality`, `wetHoldingHours`; `state.notices`. |
| Observation / alert | `observe.ts#buildObservation`; `observe-alerts.ts` alerts (`crop:head_rot`, `crop:bird_damage`, `crop:frost`, `crop:standing_shatter`, `crop:flowering_heat`, `SILO_HEATING` notice). |
| Recovery action | `spray_field`, `manage_bees`, `install_wildlife_control`, `harvest_field`, `manage_storage` dry/aerate. |
| Buyer / disposal gate | `settledLotPriceCents`, direct channels, `buildSettlementTicket`. |
| Ledger / NAV | `postLedgerEntry`; `computeNav`; `assertStateInvariants`. |
| Source symbols | `phenology.ts#advanceStandDayWithClimate`; `agronomy.ts` stand-quality fields; `crop-completion-harvest.ts` (bird, sclerotinia, moisture, storage); `drying.ts#grainNightShrinkLoss`. |
| Evidence class | source-verified |

## First persisted mutations by trigger

| Trigger | First persisted mutation | Pounds/state proof |
|---|---|---|
| Out-of-window planting | `field.cropStand` created with `plantingDay`, `plantingYear`, `gddTarget`, `yieldUnit: 'lb'`; `outside_catalog_window` warning on the order result. | `crop-completion.ts:1118-1170`; `yieldUnit` = `yield_ceiling.unit.split('/')[0]` = `lb`. |
| Frost at flowering/seed fill | `stand.gradedFrostFactor` folded into `thermalQuality`; `cumulativeQuality` drops; `stage: 'failed'` at kill threshold. | `crop-kill-gates.ts#evaluateCropKillGates`; `agronomy.ts` kill block sets `dailyQuality: 0`, `cumulativeQuality ≤ 0.02`. |
| No hives at flowering | Daily `pollinationFactor = 0.925` recorded in `qualityHistory`; `biologicalYieldPerAcre` growth scaled. | `agronomy.ts:1434-1446`; `phenology.ts:874`, `843-844`. |
| Missed head-rot spray | `stand.infectionPressure` / `leafWetnessHours` persisted from `cropWeatherStress`; harvest sets `diseaseFactor` and grade. | `crop-zones.ts#cropWeatherStress:2090`; `crop-completion-harvest.ts#sclerotiniaHarvestSettlement`. |
| Bird exposure past maturity | `birdDamagePct` on the lot (quantity + grade ceiling) and `wildlifeObservation.birdExposure`. | `crop-completion-harvest.ts:1310-1320`, `1500`; `observe-alerts.ts:4457`. |
| Damp bin | Lot `wetHoldingHours`, `wetHoldingLimitHours`, `storageQuality.handlingClass: 'oilseed'`; Night shrink and `SILO_HEATING` notice. | `drying.ts#withWetHoldingClockAtHarvest:1795`; `market-system.ts:686-722`. |
| Nutrient neglect | `field.soil.nitrogenKgHa` debited by `applyCropNutrientUptake`; `nutrientQuality` folds into `cumulativeQuality`. | `crop-nutrients.ts#applyCropNutrientUptake`; `agronomy.ts:1465`. |
| Weeds / seedbank | `field.weedSeedbank` advanced; `weedStageFromSeedbank` feeds `pestQ`. | `soil.ts#advanceWeedSeedbank`; `agronomy.ts` `pestQ`. |

Note: `harvestToInventory` stores `valueCents` per lot (cents/lb truth) and
does not post cash; cash/NAV moves when a buyer settles or through the ledger.
