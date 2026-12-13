# Verification - grain dry-down and moisture farmer

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed**; no dispatcher probe authorized.

## What was verified (source-verified)

- Registry/schema path: `TOOL_REGISTRY`, `providerVisibleTools`,
  `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`,
  `normalizeToolArgKeys`, `invokeTool` and the state-commit behaviour of
  `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1526-1625`).
- Tools: `get_field_status`, `get_storage_status`, `get_inventory`,
  `get_weather_forecast`, `harvest_field`, `manage_storage`, `store_grain`,
  `settle_elevator`, `sell_spot`, `sell_direct`, `settle_specialty_contract`.
- Drying: `estimateDrying`, `dryGrainLot`, `planDryerBatch`,
  `dryerBatchFuelGallons`, `safeStorageMoisture`, `dryingBatchId`, once-keyed
  ledger helpers, and the over-capacity branch.
- Aeration: `aerateGrainLot`, `aerationEquilibriumMoisturePct`,
  `storageAirForDay`, `resolveAerationHumidity` (caller search), `clearWetClockIfDry`.
- Harvest: `estimateFieldHarvestMoistureWithHumidityPct`,
  `calibratedDrydownRatePctPerDay`, `soybeanShatterBushelsPerAcre`,
  `moistureCoupledHarvestLossPct`, `harvestGrade`, `moistureDiscountCents`,
  `harvestToInventory`, `applyCropWorkOrderCompletion`.
- Night risk: `advanceWetHoldingClocks`, `siloHeatingRisk`,
  `storageCapacityAvailable`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`,
  `createMarketSystem`.
- Sale/durability: `settledLotPriceCents`, `sellSpotLot`, `lienSaleGuard`,
  `buildObservation`, `assertStateInvariants`, `computeNav`, `scoreFarmRun`.

## What was not verified

- No runtime probe, no 365-day run, no tests (batch rules forbid the full suite).
- `harvest.ts` was checked at its exported symbol and call sites, not fully read.
- Dryer fuel-band calibration values were not re-derived.
- Persona profitability: **not established**.
- `lat check` was not run: batch rules forbid the full check chain and the
  `lat` binary is not installed here.

## Queries used

- grep `resolveAerationHubidity` / `resolveAerationHumidity`, `aerateGrainLot|aerationEquilibriumMoisturePct`
- grep `calibratedDrydownRatePctPerDay|soybeanShatterBushelsPerAcre|estimateFieldHarvestMoistureWithHumidityPct|moistureCoupledHarvestLossPct|grainNightShrinkLoss|siloHeatingRisk`
- grep `dryingFeePaidCents`, `wetHoldingLimitHours:`, `clearWetClockIfDry`
- python read of `input-schema-fallbacks.json` for `manage_storage` keys
- reads: `storage.ts:400-460,1010-1300,1420-1740,2094-2140,2320-2430`,
  `drying.ts:420-460,2140-2286`, `harvest-moisture.ts:136-360`,
  `crop-completion-harvest.ts:500-650`, `market-system.ts:530-710`,
  `storage-logistics.ts:270-340,809-1160`, `observability.ts:230-350`,
  `dispatcher.ts:1500-1650`, `registry-types.ts:400-459`.

## Evidence summary

| Claim | Class |
|---|---|
| Harvest moisture state-derived, caller cannot set | source-verified |
| Drying capacity-planned, catalog-priced, once-keyed | source-verified |
| Over-capacity partial dry commits under rejection (D31-R1) | source-verified |
| Aeration air weather-derived, caller overrides ignored | source-verified |
| `resolveAerationHumidity` dead (D31-R2) | source-verified |
| Storage equilibrium uses non-climate weather (D31-R3) | source-verified |
| Aeration re-wetting does not stamp a wet clock (D31-R4) | source-verified |
| Night shrink/heating posted once | source-verified |
| Sale outlets share lot truth, no caller prices | source-verified |
| Persona profitability | not established |
