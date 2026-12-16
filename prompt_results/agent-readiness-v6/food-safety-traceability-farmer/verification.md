# Verification - food safety traceability

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `foodSafetyStatusTool`, `herdStatus`, `buildObservation`, `treatLivestock`, `recordTreatment`, `checkLivestockSaleAllowed`, `withdrawalTicksRemaining`, `residueTestOutcome`, `matchingWithdrawalActive`, `traceabilityComplete`, `finishedGoodSaleBlock`, `sellLivestockProduct`, `sellLivestock`, `marketsToolEntries`, `livestockSaleGate`, `processValueAddedBatch`, `sellFinishedGoodLot`, `processHarvestLot`, `inspectionDefectReveal`, `logisticsToolEntries`, `applyDeliveryWindowMisses`, `settleDueProcessing`, `foundationToolEntries`, `schedulerToolEntries`, `evaluateVerificationCheck`, `recordChainAudit`, `recordCompletedWorkOrder`, `postLedgerEntry`, `scoreFarmRun`, `cleanAuditCreditCents`, `assertStateInvariants`, `assertOperationsLogState`.
- Read `matchingWithdrawalActive` to check the prior note's direction.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
sed -n '70,105p' src/farmbench/engine/food-safety.ts
grep -n "matchingWithdrawalActive" src/farmbench/engine/livestock-sale-gate.ts
```
