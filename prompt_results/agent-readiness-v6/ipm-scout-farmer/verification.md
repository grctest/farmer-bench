# Verification - IPM scout

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`, `TOOL_ARG_KEYS_BY_NAME`, `fallbackArgKeysFor`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`; `fieldWorkToolEntries`, `infoEconomyToolEntries`, `createScoutingRecord`, `appendScoutingRecord`, `pestEpidemiologyAdvice`, `pestDegreeDayPressure`, `diseaseInfectionPressure`, `pestTreatmentDecision`, `createSprayWorkOrder`, `applySprayLabelChecks`, `checkStandardSprayBlocks`, `activateOperationWorkOrder`, `applySprayWorkOrder`, `sprayCoverageEfficacy`, `fieldMoaResistance`, `resistanceFactorAfterSpray`, `projectResistanceTrajectory`, `sprayThresholdBlock`, `releaseBeneficials`, `beneficialSuppression`, `createOperationWorkOrder`, `weedCompletionCharges`, `fieldPestQuality`, `createAgronomySystem`, `harvestGrade`, `sellSpotLot`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`.
- Confirmed live callers for `pestTreatmentDecision` and `weedToolDecision`, and no caller for `projectResistanceTrajectory`.
- Confirmed `ScoutingRecord` has no zone field.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
grep -rn "projectResistanceTrajectory" src/farmbench --include='*.ts'
sed -n '699,760p' src/farmbench/tools/registry/field-work.ts
```
