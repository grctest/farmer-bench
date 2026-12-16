# Verification - irrigation and water rights

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `waterToolEntries`, `waterOpsToolEntries`, `cropAnimalExpansionToolEntries`, `fieldWorkToolEntries`, `acquireWaterRight`, `checkIrrigationFeasibility`, `applyIrrigateCompletion`, `applyWinteriseCompletion`, `fieldWaterBudgetView`, `applyCropWorkOrderCompletion`, `setVariableIrrigation`, `settleVariableIrrigation`, `sensorIrrigationAdvice`, `createIrrigateWorkOrder`, `createFertilizerWorkOrder`, `armFrostProtection`, `advanceWaterOpsNight`, `servicePivot`, `setDrainageOutlet`, `createLaborSystem`, `frostProtectionOutcome`, `winterisationStatus`, `burstPipeOutcome`, `etDeficitYieldFactor`, `WATER_STRESS_KY`, `waterStress`, `isTrafficable`, `assertSensingMarketingWaterState`.
- Read `settleVariableIrrigation` and the completion arithmetic that follows it (water-rights.ts 1800-1860) to confirm `F27-01`.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
grep -n "settleVariableIrrigation\|irrigationVolumeLitres(appliedMm\|irrigationEnergyKwh(" src/farmbench/engine/water-rights.ts
```
