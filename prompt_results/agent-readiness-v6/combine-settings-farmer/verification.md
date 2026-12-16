# Verification - combine settings

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `combineLossFromSettings`, `headerMismatchOutcome`, `rockIngestionOutcome`, `harvestToInventory`, `combineRotorLossPct`, `crackedGrainDockPct`; `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `machineGrounded`, `coldStartFailureRisk`, `axleLimitLb`, `createMachinerySystem`; `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `assessWorkWindow`, `workWindowAlerts`, `isTrafficable`, `workerSkillFactor`.
- Confirmed `combineLossFromSettings` is the live harvest authority (`crop-completion-harvest.ts:1048`, `crop-zone-commit.ts:389`) and that the Night copy uses the machinery helpers.
- Read `combineRotorLossPct`/`crackedGrainDockPct` and the Night usage to confirm the percent/fraction mismatch.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
grep -n "lossPct\|combineRotorLossPct" src/farmbench/engine/machinery-system.ts | head
sed -n '1700,1755p' src/farmbench/engine/machinery.ts
```
