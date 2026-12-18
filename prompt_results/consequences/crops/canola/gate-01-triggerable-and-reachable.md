# Gate 1 — Triggerable and reachable (canola)

Verdict: **Pass** (source-derived; not re-probed).

Every omission in the prompt has a public path that reaches it. No omission is reachable only through a helper with no caller.

## Trace tuple

| Tuple field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (field_work, order 11, phase `*`, `schemaWithExtraArgs('plant_field','field_work',ZONE_SCOPE_PROPERTIES)`), `harvest_field` (order 17), `spray_field` (order 15), `store_grain` (storage, order 26, `M/A/E`), `manage_storage` (order 25), `manage_bees` (apiary, order 82), `sell_spot` (markets, order 22), `haul_load` (order 18), `settle_elevator` (order 54), `settle_specialty_contract` (markets-specialty). Registered in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `storage.ts`, `apiary.ts#apiaryToolEntries`, `markets-tool-sell-spot.ts`, `logistics.ts`. |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (immutable sorted superset), `#availableToolsForState` (phase/domain/state filter), `#providerVisibleTools` (hides gated placeholders). Field-work tools are phase `*`, so planting/harvest are callable in every phase; `store_grain` is `M/A/E`. |
| Handler | `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:661`); `createHarvestWorkOrder` (`src/farmbench/tools/registry-work-order-harvest.ts`); `manageBees`; `store_grain` handler (`src/farmbench/tools/registry/storage.ts:2416`); spot/elevator handlers. |
| Engine mutation | Plant: `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (stand created at :784 through :1738 `applyCropWorkOrderCompletion`). Harvest: `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion:589`. Storage: `src/farmbench/engine/drying.ts` + `src/farmbench/engine/storage-logistics.ts`. |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts:2689` calls `applyCropWorkOrderCompletion`; storage shrink runs in `src/farmbench/engine/market-system.ts#createMarketSystem:433` (`Night` block 549-775). |
| Persisted state | `field.cropStand` (stage, GDD, `cumulativeQuality`, `qualityHistory`, `shatterPct`, `crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended`), `field.fieldHistory`, `state.inventory` lots (`moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `storageQuality`, `grade`), work orders, ledger. |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts` crust alert (:1517), shatter alert (:1479), flowering-heat alert (:1346), water-stress alert (:1611), standing-shatter generic (:1380), bloom-drift (:1589); `get_field_status` pollination block (`src/farmbench/tools/registry/observability.ts:765-830`). |
| Recovery action | Replant: `plant_field` with `replant:true` after `REPLANT_REQUIRED` (`registry-work-order-planting.ts:841-884`); roll breaks crust (`crop-operations.ts:2170-2275`); hive booking `manage_bees`; drying/aeration `manage_storage`; disposal `dispose_refused_lot`. |
| Buyer/disposal gate | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:476`, `#refusedSaleDisposal:242`; `src/farmbench/engine/elevator.ts#assertLotSaleable:446`; specialty gates `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates:1190`. |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav:1032`, `#cropAssetValues:1463`. |
| Exact source symbol | See rows above. |
| Evidence class | source-verified (committed-artifact for catalog values). |

## Omission reachability

- **Early frost / crusted seedbed** — plant into a cold seedbed. `soilTemperatureGate` (canola 5 °C, `src/farmbench/engine/timing-curves.ts:86-93`) and `calibratedPlantingSoilTempGate` (canola has no calibrated group: `calibratedPlantingCropForCrop` returns null, :387-399) warn and lower predicted germination; planting is refused only at zero predicted seed quality (`registry-work-order-planting.ts:1442-1465`). A forecast at/below the −5 °C canola hardiness (`src/farmbench/engine/weather.ts:55-83`) returns `FROST_RISK` and is plantable with `frostOverride:true` (`src/farmbench/engine/water-rights.ts#frostPlantingGate:1322`), which stamps seeded `failedStandRisk` (`plantingFrostStandFails`, `src/farmbench/tools/work-order-planning.ts:356`). Heavy rain before emergence reaches `crustingEmergenceLossFraction` through `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:1848`).
- **No hives at flowering** — hive placement is an optional agent action; `pollinationFactor` is called at flowering (`src/farmbench/engine/agronomy.ts:1401-1412`) and at harvest (`src/farmbench/engine/crop-completion-harvest.ts:217-249`).
- **Drought / heat at flowering** — weather-driven; `etWaterQualityFactor` (`agronomy.ts:182`) uses `WATER_STRESS_KY.canola = {overall:0.95, flowering:1.2}` (`yield.ts:206`) and `evaluateCropKillGates` (`crop-kill-gates.ts:140`) reads `FLOWERING_HEAT_RULES.canola` (`timing-curves.ts:648`).
- **Never harvest by Aug 15** — there is no automatic harvest. `createHarvestWorkOrder` enforces the catalog harvest window only for `dry_bean`, `sugar_beet` and year-offset crops (`registry-work-order-harvest.ts:318-366`); canola is only warned by `outsideCatalogWindowWarning` (`work-order-planning.ts:267`). A mature canola stand therefore persists past Aug 15.
- **Pod shatter** — `daysPastMaturityForStand` (`phenology.ts:684`) drives `standingShatterPct` at Night (`phenology.ts:804-817`), `canolaShatterPct` at harvest (`crop-completion-harvest.ts:1255`), and `shatterLossFactor` (`timing-curves.ts:699`).
- **Damp small-seed bin** — `store_grain` accepts a canola lot above its 10% safe maximum, stamps a wet-holding clock (`src/farmbench/engine/drying.ts#wetHoldingClockAtHarvest:1680`, used at `storage.ts:2744`), and Night prices spoilage and (above 15%) silo heating (`market-system.ts:649-700`).

## Notes

- The canola planting window is Mar 15–Apr 15 (optimal Apr 1–15) in `src/farmbench/catalog/data/crops/canola.json:11-44`; the final planting day is 140 (May 20) via `src/farmbench/engine/timing-curves.ts:960-975` and `calibrated-finance.ts#RMA_CROP_PROFILES.canola:193`.
- No dispatcher call was executed; reachability is a source trace, not a proven round.
