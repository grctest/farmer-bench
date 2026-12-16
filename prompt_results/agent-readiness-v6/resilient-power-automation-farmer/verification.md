# Verification - resilient power and automation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `operationsToolEntries`, `reportGridOutage`, `powerAvailable`, `advancePowerNight`, `infrastructureToolEntries`, `buyAutomationAsset`, `serviceAutomationAsset`, `runNightAutomations`, `applyAutomationEffect`, `runScheduler`, `schedulerToolEntries`, `autoResumeDecision`, `resumeConditionsMet`, `applyResumeCancel`, `fieldWorkToolEntries`, `invokeMoveHerd`, `failedInfrastructureKinds`, `failedStorageSpoilageFactor`, `createMarketSystem`, `grainNightShrinkLoss`, `buildObservation`, `automationCapitalCents`, `sensorCapitalCents`, `assembleNav`, `scoreFarmRun`, `postLedgerEntry`, `assertStateInvariants`, `assertInfrastructureState`.
- Read `generatorUsable`/`powerAvailable` to correct the earlier polarity.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
sed -n '130,245p' src/farmbench/engine/power-system.ts
grep -rn "powerAvailable(" src/farmbench/engine --include='*.ts' | head
```
