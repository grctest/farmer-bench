# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No fixed-seed dispatcher probe was run (optional, not authorised).

Evidence basis: `source-verified`. seed: not run; rulesetId: `realism_v1`; opening: default `buildStartingState`; horizon: 365 days.

## Method

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not read.
2. Re-derived every status from source; prior reports were not used for status (only the prompt's own remediation notes were checked and re-tested).
3. Followed the dispatcher path from `TOOL_REGISTRY` through `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, `invokeTool`, then handler → engine mutation → Night → observation → ledger/scoring → invariants.
4. No `bun test`, full check chain, live model provider, or source/test/catalog/config/`lat.md/` edit was performed.

## Resolved source anchors

Every `src/...ts#symbol` cited in this report was resolved against the current tree (file present, symbol present). Checked list:

| Area | Symbols verified |
|---|---|
| Dispatcher/registry | `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`; `validateToolArgs`; `normalizeToolArgKeys`; `invokeTool` |
| Tool groups | `storageToolEntries`, `observabilityToolEntries`, `observeToolEntries`, `fieldWorkToolEntries`, `logisticsToolEntries`, `sellSpotToolEntries`, `marketChannelsToolEntries`, `marketsToolEntries`, `specialtyMarketToolEntries`, `schedulerToolEntries` |
| Drying | `estimateDrying`, `dryGrainLot`, `planDryerBatch`, `dryerBatchFuelGallons`, `dryerFuelCostCents`, `safeStorageMoisture`, `aerateGrainLot`, `aerationEquilibriumMoisturePct`, `aeratedMoisturePct`, `mycotoxinRiskIndex`, `effectiveGradeForLot`, `grainStorageRiskReadout`, `preSaleStorageRiskView`, `clearWetClockIfDry`, `grainNightShrinkLoss`, `applyCoStoredRiskIndexesNight`, `aerationStorageServiced`, `aerationFanServiced`, `aerationFanHoursUsed`, `cropHeatDamageShare`, `maxDryingAirTempCForCrop`, `setDryingAirTempC`, `effectiveDryingAirTempC`, `dryerBatchOnceKey`, `dryerBatchFeeOnceKey`, `dryingBatchId`, `assertDryingBatchState`, `MAX_DRYER_BUSHELS_PER_CALL` |
| Moisture/weather | `estimateFieldHarvestMoistureWithHumidityPct`, `moistureCoupledHarvestLossPct`, `resolveAerationHumidity`, `CALIBRATED_DRYDOWN`, `calibratedDrydownRatePctPerDay`, `soybeanShatterBushelsPerAcre`, `soybeanEmcMoisturePct` |
| Harvest/lot | `harvestGrade`, `moistureDiscountCents`, `harvestToInventory`, `applyCropWorkOrderCompletion`, `estimateHarvestMoisture`, `applyHarvestCompletion`, `harvestShatterFactor`, `harvestGradeForCrop`, `settlementGradeCapForLot`, `upsertHarvestSummary`, `harvestFrostOutcome`, `predictedHarvestMoistureFor` |
| Storage/risk | `advanceWetHoldingClocks`, `siloHeatingRisk`, `storageCapacityAvailable`, `storageAirForDay`, `withAerationMetadata`, `validAerationEquilibriumPct`, `expireAerationEquilibria`, `binPrepSpoilageMultiplier`, `binMixingSpoilageShare`, `clearCoStorageStamps` |
| Market/sale | `createMarketSystem`, `settledLotPriceCents`, `wetLotSettlementAdjustment`, `bushelOnlyLotBlock`, `sellSpotLot`, `assertLotSaleable`, `elevatorSettlementTicketId`, `lienSaleGuard`, `storageAerationAlerts` |
| Scoring/invariants | `computeNav`, `scoreFarmRun`, `refusedLotNavHaircutCents`, `FORCED_LIQUIDATION_HAIRCUTS`, `assertStateInvariants` |
| Durations/units | `dryingFuelGalPerBuPerPoint`, `DRYER_LITRES_PER_GALLON` |

Result: **0 missing anchors** in the report's citations.

## Fixed-tool schema checks

- `manage_storage` generated schema (`src/farmbench/tools/input-schema-fallbacks.json` → `tools.manage_storage`) includes `targetMoisturePct`, `availableHours`, `lotId`/`lot_id`, `structureId`, `cropId`, `moisturePct`, `bushels`, `airflowHours`, `temperatureC`, `airTemperatureC`, `relativeHumidityPct`. → V31-04 refuted.
- `harvest_field` declared schema includes zone scope, header, combine settings, frost override, `forecastMinC`, `use`. → `forecastMinC` drop confirmed (DD-05).
- `settle_elevator` and `sell_spot` reject/ignore caller price keys (`CALLER_PRICING_IGNORED` / `ignoredArgs`). → verified.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crop-operations.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |

## Runtime status

- `runtime-probed`: **none**. No fixed-seed dispatcher probe, no `bun test`, no live model provider.
- Any "succeeds" statement in the stage documents is a source-path claim only; runtime success is explicitly not claimed.
- `committed-artifact` and `historical` claims were not used to establish current status.

## Summary

- Anchors resolved: all cited.
- Missing source anchors: 0.
- Missing lat.md references: 0.
- Findings: 1 High, 2 Medium, 3 Low, plus 1 resolved (V31-01) and 1 refuted (V31-04).
- Overall verdict: **Partially functional** (source-verified; economic result not re-probed).
