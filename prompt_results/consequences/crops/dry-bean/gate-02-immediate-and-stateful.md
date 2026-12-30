# Gate 2 — Immediate and stateful

**Verdict: Fully functional (source-verified) for the reachable triggers.**

The first material effect of every reachable dry-bean omission mutates
persisted state: stand quality/GDD, field field-history, lot moisture/grade,
wet-holding clock, and the unharvested carry-over marker. The one exception is
the bin/dryer row, which cannot be triggered at all for a `lb` dry-bean lot
(**F1**) — there is no persisted bin/heating mutation because there is no
reachable call.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `field_work action=plant_field` (`plantDate`, `cropId`, `replant`), `field_work action=harvest_field`, `field_work action=spray_field`, `manage_storage action=store_grain|dry_batch|aerate|set_drying_temp`, `sell_spot`, `settle_elevator`. |
| Registration & availability predicate | `tools/registry.ts#TOOL_REGISTRY` / `#availableToolsForState` (phase-gated); `field_work` phases `M/A/E`. |
| Handler | `registry-work-order-planting.ts#createPlantingWorkOrder`, `registry-work-order-harvest.ts#createHarvestWorkOrder`, `registry/storage.ts`, `markets-tool-sell-spot.ts#sellSpot`. |
| Engine mutation | `crop-completion.ts#applyPlantCompletion` writes `field.cropStand` (`stage`, `gddAccrued`, `cumulativeQuality`, `infectionPressure`); `crop-completion-harvest.ts#applyHarvestCompletion` writes `field.cropStand.shavingHistory`/quality and mints the `inventory[]` lot with `moisturePct`, `grade`, `valueCents`, `storageQuality`; `crop-zone-commit.ts#settleZonedHarvest` adds `wetHoldingHours`/`wetHoldingLimitHours`; `agronomy.ts` ticks the stand. |
| Scheduler / Night caller | `tick.ts#runTick` → agronomy tick + `market-system.ts` Night pass (`advanceWetHoldingClocks`, `grainNightShrinkLoss`, `siloHeatingRisk`). |
| Persisted state | `field.cropStand` (stage/GDD/quality/infectionPressure/shatterPct/crustLossPct), `field.fieldHistory` (crop year row + unharvested marker), `inventory[]` lot (`moisturePct`, `grade`, `valueCents`, `storageQuality`, `wetHoldingHours`, `wetHoldingLimitHours`), `notices[]`, `ledger`. |
| Observation / alert | `observe.ts#buildObservation`; `observe-alerts.ts` (`crop:head_rot`, `crop:bean_shatter`, `field:unharvested`, `SILO_HEATING`). |
| Recovery action | `spray_field`, `plant_field replant`, `terminate_crop`, `dispose_refused_lot`. |
| Buyer / disposal gate | `market-sale-paths.ts#cropQualityRefusal` (>22% moisture, sample grade). |
| Ledger / NAV | `harvest.ts`/`crop-completion-harvest.ts` once-keyed harvest ledger; `market-system.ts` `postMarketRealizedLoss`; `scoring.ts#computeNav`. |
| Source symbols | `crop-quality.ts#cropQualityRefusal`, `#sclerotiniaTimingGrade`, `#dryBeanPodShatterLb`; `storage-logistics.ts#advanceWetHoldingClocks`; `crop-zones.ts#cropWeatherStress`. |
| Evidence class | source-verified |

## Immediate effects by trigger

| Trigger | First persisted mutation |
|---|---|
| Plant outside window | `cropStand` created with `plantingDay` + reduced `yieldPotentialPerAcre` from `plantingDateYieldFactor`; `finalPlantingCoverage = 'void_uninsured'`. |
| Crusting rain | `cropStand.crustLossPct` from `crustingEmergenceLossFraction`; reduced emerged plants. |
| Frost at pod fill | `evaluateCropKillGates` marks the stand failed (deathCause) — stand removed at next tick (persisted before reset). |
| Wet harvest >22% | `inventory[].moisturePct > 22` and `storageQuality` recond record; `cropQualityRefusal` returns `CROP_QUALITY_REFUSED` with `zeroPayable: true` at every outlet. |
| Sclerotinia (unsprayed) | `harvestReport.diseasePressure`/`diseaseFactor` and `grade ≤ 'US No. 2'` stamped on the harvested lot; `sclerotiniaTimingGrade` → 'sample' when untreated pressure ≥ 0.6. |
| Harvest past Oct 20 (via order booked on/before day 234) | lot quantity reduced by `dryBeanPodShatterLb` (persisted as `harvestReport.dryBeanShatterLb` / lot quantity shortfall). |
| Sclerotinia host-group rotation | `field.fieldHistory` row written; `refinedRotationQualityFactor` uses `rotationPathogenPressure` (host-group aware) when the successor is planted. |

## Boundedness of first effects

- `cropWeatherStress` clamps crust loss to `CRUSTING_EMERGENCE` 20–35%.
- `dryBeanPodShatterLb` is integer pounds in `[0, 400]`.
- `sclerotiniaDiseasePressure` is bounded `[0, 1]`; `grade` capped at `sample`.
- `cropQualityRefusal` returns at most one refusal; `zeroPayable` is boolean.
