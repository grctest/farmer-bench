# Verification - weed program

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `observabilityToolEntries`, `fieldWorkToolEntries`, `infoEconomyToolEntries`, `buildObservation`, `createAgronomySystem`, `advanceWeedSeedbank`, `decayHerbicideCarryover`, `createSprayWorkOrder`, `withRecordedSprayMode`, `fieldMoaResistance`, `resistanceFactorAfterSpray`, `createOperationWorkOrder`, `activateOperationWorkOrder`, `applyFieldOperationCompletion`, `weedToolDecision`, `weedCompletionCharges`, `WEED_TOOL_ECONOMICS`, `postLedgerEntry`, `tillagePolicySettlement`, `tillageSystemForbids`, `rotationAcceptance`, `plantingRotationQuality`, `rotationWeedPressure`, `applySprayLabelChecks`, `checkApplicationLabel`, `reiOverrideConsequence`, `refinedRotationQualityFactor`, `harvestGrade`, `sellSpotLot`, `scoreFarmRun`, `assertStateInvariants`.
- Read the agronomy seedbank call site and the control writes to distinguish live math from the projection.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
sed -n '1475,1500p' src/farmbench/engine/agronomy.ts
sed -n '1255,1335p' src/farmbench/engine/soil.ts
grep -n "weedSeedbank" src/farmbench/engine/crop-operations.ts | head
```
