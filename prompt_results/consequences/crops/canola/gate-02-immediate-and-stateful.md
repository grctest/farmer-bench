# Gate 2 — Immediate and stateful — canola

Run identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days. Evidence: **source-verified**; no runtime probe.

**Verdict: Pass (source-verified).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (`ZONE_SCOPE_PROPERTIES`, `phase:'*'`), `spray_field` (`M/A/E`), `harvest_field` (`phase:'*'`), `manage_storage` (`M/A/E`), `manage_bees` (`M/A/E`). Schemas via `exportToolSchemas` (`registry.ts:1208`). |
| Registration and availability predicate | `fieldWorkToolEntries`, `apiaryToolEntries`, `storageToolEntries` registered in `TOOL_REGISTRY`; `isToolAvailableInPhase` gating (`registry.ts:1033`). |
| Handler | `createPlantingWorkOrder`; `applyPlantCompletion`; `cropWeatherStress`; `applyHarvestCompletion`; `applyHarvestFieldChanges`; `grainNightShrinkLoss`. |
| Engine mutation | First persisted mutation on planting is `field.cropStand` (stage `planted`, `plantingDay`, `populationFactor`, `seedQuality`, `targetPlantsPerAcre`, `yieldPotentialPerAcre`). First persisted mutation on frost is `effectData.frostStandFailed` then `populationFactor` thinning in `applyPlantCompletion` (`crop-completion.ts:910-965`). First persisted mutation on crusting is `stand.crustLossPct` / `stand.emergedPlantsPerAcre` / `stand.replantRecommended` (`agronomy.ts:1992-2005`). First persisted mutation on shatter is `stand.shatterPct` (`phenology.ts:862`). First persisted mutation on damp storage is `lot.quantity`, `lot.valueCents`, `lot.grade`, `lot.storageQuality.storageLossPct` in `market-system.ts` Night. |
| Scheduler/Night caller | `runTick` → `agronomy` per-field tick; `market-system` Night; `scheduler/index.ts` completion. |
| Persisted state | `field.cropStand` fields listed in gate 1 (`stage`, `gddAccrued`, `populationFactor`, `emergedPlantsPerAcre`, `crustLossPct`, `replantRecommended`, `shatterPct`, `infectionPressure`), `field.soil`, `field.compaction`, `field.weedSeedbank`, `field.fieldHistory`, `inventory` lot fields, `notices`, `ledger`. |
| Observation/alert | `crop:canola_crust:<fieldId>` (enablingTool `plant_field`, deadline), `crop:replant`, `crop:crust`, `crop:population_gap`, `crop:frost`, `crop:flowering_heat`, `crop:water_stress`, `crop:shatter:<fieldId>`, `crop:standing_shatter` excluded for canola, `storage:aeration:<lot>`, `SILO_HEATING` notice after the Night loss. |
| Recovery action | `plant_field` with `replant:true` (allowed only when stand `stage === 'failed'` or `replantRecommended === true`), `spray_field`, `manage_storage` action `dry`/`aerate`, `manage_bees`. |
| Buyer/disposal gate | `settledLotPriceCents` enforces persisted grade/moisture/refusal; soil contamination/off-type gates via specialty identity; `sell_spot` and `settle_elevator` use `buildSettlementTicket`. |
| Ledger/NAV settlement | Seed debit posts via planting `seedCostCents` (`postPlantingSeedExpense`); harvest sale posts to cash/inventory; Night storage shrink posts a realized storage loss (`postMarketRealizedLoss`); `computeNav` reads cash, inventory, receivables, liabilities. |
| Exact source symbols | `applyPlantCompletion` (stand write, `frostStandFailed`), `cropWeatherStress` (crust, emerged, replant), `advanceCropStandTick` / `advanceStandDayWithClimate` (`shatterPct`), `market-system.ts` Night (`grainNightShrinkLoss`, `siloHeatingRisk`), `withFieldHistory`. |
| Evidence class | source-verified; committed-artifact catalog values. |

## Stateful first effects (source-verified)

1. **Frost at early planting:** `frostPlantingGate` returns `failedStandRisk` 0.65 (severe ≤0 C) or 0.3; `plantingFrostStandFails` is seeded per field/day; when true `planterPopulationFactor = populationFactor × (1 − failedStandRisk)` and the stand is created with that reduced population. The effect is persisted on `field.cropStand`; it is not a transient notice.
2. **Crusting on small seed:** `crustingEmergenceLossFraction` (20–35% loss on loam/clay_loam, 25–75 mm rain in 48 h) reduces `emergedPlantsPerAcre`; below `REPLANT_TRIGGERS.canola.thresholdPlantsPerAcre = 270,000` (target 393,250) it sets `replantRecommended = true`.
3. **No hives at flowering:** `canonicalPollinationFactor` uses `CROP_POLLINATION.canola=[0.5,0.5]`; the flowering tick records a `pollinationFactor` in `qualityHistory` and `pollinationFactorSum`, which persists and lowers `biologicalYieldPerAcre` via `growthSufficiency`/quality.
4. **Pod shatter:** `standingShatterPct` persists on `stand.shatterPct`; harvest also recomputes `canolaShatterPct` from `daysDelayed` and `leafWetnessHours` and applies it to `exposureQuantityFactor` and the US No. 2 grade ceiling.
5. **Damp bin:** Night `grainNightShrinkLoss` and `siloHeatingLossBu` mutate `lot.quantity` and `lot.valueCents` once per lot per Night; grade ages via `grainGradeAfterAging`.

## Negative/positive assertions

- **Positive:** after a spring frost event on a planted canola stand, `field.cropStand.populationFactor` is strictly less than the booked value and remains so across ticks (no silent reset in `advanceCropStandTick`).
- **Negative:** a canola stand never replaces its `populationFactor` with a row-crop default; the 0.65 final-stand fraction is applied once in `yieldPopulationFactor` and is not overwritten by `applyPlantCompletion`.
