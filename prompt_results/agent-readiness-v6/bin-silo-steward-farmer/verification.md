# Verification - bin and silo steward

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `storageToolEntries`, `getStorageStatus`, `grainStorageRiskReadout`, `binPrepSpoilageMultiplier`, `BIN_PREP_COST_CENTS`, `createMarketSystem`, `storageCapacityAvailable`, `binMixingDecision`, `transferGrainLot`, `rootQuantityCwt`, `aerateGrainLot`, `aerationEquilibriumMoisturePct`, `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `siloHeatingRisk`, `failedStorageSpoilageFactor`, `advanceStoredCropQuality`, `grainGradeAfterAging`, `settlementGradeAfterStorage`, `logisticsToolEntries`, `elevatorMoistureDisposition`, `inspectionDefectReveal`, `settledLotPriceCents`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`, `assertBinEntryState`.
- Read `binPrepSpoilageMultiplier`, the prep handler and `transferGrainLot`.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
sed -n '670,705p' src/farmbench/engine/storage-logistics.ts
sed -n '915,955p' src/farmbench/engine/storage-logistics.ts
```
