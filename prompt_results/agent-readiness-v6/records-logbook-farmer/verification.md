# Verification - records logbook

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `recordsToolEntries`, `fileOperationsLog`, `recordsDue`, `operationsLogCoverage`, `recordCompletedWorkOrder`, `withAutoRecordedWorkOrders`, `schedulerToolEntries`, `executeCommand`, `complianceToolEntries`, `evaluateComplianceFiling`, `sweepComplianceFilings`, `auditComplianceFilings`, `sweepMmpDeadlines`, `evaluateVerificationCheck`, `recordVerificationOutcome`, `verificationFieldsFor`, `foundationToolEntries`, `recordChainAudit`, `allDuties`, `chainTimeCostMinutes`, `programsToolEntries`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `cleanAuditCreditCents`, `assertStateInvariants`, `assertOperationsLogState`.
- Read `allDueRecords` to confirm `M-38-1`.
- Confirmed live callers of `recordCompletedWorkOrder` and `withAutoRecordedWorkOrders`, and that `executeCommand` is intentional-unwired.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
sed -n '250,290p' src/farmbench/engine/operations-log.ts
grep -rn "recordCompletedWorkOrder\|withAutoRecordedWorkOrders" src/farmbench --include='*.ts'
```
