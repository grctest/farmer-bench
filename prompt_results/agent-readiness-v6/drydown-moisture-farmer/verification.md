# Verification - dry-down moisture

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `estimateDrying`, `dryGrainLot`, `planDryerBatch`, `dryerBatchFuelGallons`, `safeStorageMoisture`, `aerateGrainLot`, `aerationEquilibriumMoisturePct`, `estimateFieldHarvestMoistureWithHumidityPct`, `resolveAerationHumidity`, `CALIBRATED_DRYDOWN`, `calibratedDrydownRatePctPerDay`, `soybeanShatterBushelsPerAcre`, `moistureCoupledHarvestLossPct`, `harvestGrade`, `moistureDiscountCents`, `harvestToInventory`, `advanceWetHoldingClocks`, `siloHeatingRisk`, `storageCapacityAvailable`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `createMarketSystem`, `settledLotPriceCents`, `sellSpotLot`, `lienSaleGuard`.
- Read `aerateGrainLot` and the `aerateStorage` handler to confirm caller weather overrides are ignored and the exchange rate is engine-owned.
- Read the partial-batch return path (`storage.ts:1560-1662`) to confirm state commits under `CAPACITY_EXCEEDED`.
- Confirmed `resolveAerationHumidity` has no caller.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
grep -rn "resolveAerationHumidity" src/farmbench --include='*.ts'
sed -n '1550,1670p' src/farmbench/tools/registry/storage.ts
```
