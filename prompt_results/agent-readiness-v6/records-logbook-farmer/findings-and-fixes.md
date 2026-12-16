# Findings and fixes - records logbook

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## M-38-1 - Medium - One log entry can clear several completed work orders

- **Evidence (SV):** `src/farmbench/engine/operations-log.ts:268-276` (`allDueRecords`): an entry with no `workOrderId` satisfies every order where `entry.action === order.operation && entry.targetId === order.fieldId`. `operationsLogCoverage` reuses that due list, so coverage and alerts inherit the same overstatement.
- **Impact:** an agent can file one "spray on F-001" entry and clear all spray orders on that field, hiding real missing records from both the alert and the coverage percentage.
- **Fix:** require `workOrderId` for agent-filed entries that are meant to close work (or match only the most recent unrecorded order per action/target), and count unmatched entries as general notes rather than work evidence.
- **Positive regression:** two spray completions on F-001 need two entries; filing one leaves the other due.
- **Negative regression:** an entry with the exact `workOrderId` clears exactly that order.

## F38-02 - Low - Clean-audit credit is a NAV/credit bucket, not cash

- **Evidence (SV):** `src/farmbench/engine/verification.ts#cleanAuditCreditCents` pays `CLEAN_AUDIT_CREDIT_CENTS` (5,000) only when every evidence gate is clean; `lat.md/scoring.md#NAV and outcomes` describes traceability credit as a NAV bucket.
- **Impact:** the agent may expect cash; the credit changes NAV.
- **Fix:** name the settlement form (NAV bucket vs cash) in the tool result.
- **Positive regression:** a clean audit result states `settlesAs: 'nav-bucket'` and the NAV breakdown shows the credit.
- **Negative regression:** a dirty audit shows zero credit.

## F38-03 - Low - `withAutoRecordedWorkOrders` backfills only from one tool path

- **Evidence (SV):** `src/farmbench/tools/registry/scheduler.ts:1129` calls it; the Night scheduler completion writes records separately via `recordCompletedWorkOrder` (`scheduler/index.ts:2538`). Two writers, one log.
- **Impact:** a log filed by backfill and one filed at completion can coexist with different id conventions.
- **Fix:** route both through one `recordCompletedWorkOrder` with a shared idempotency key.
- **Positive regression:** a completed order produces exactly one record whether or not backfill runs.
- **Negative regression:** re-running backfill adds nothing.
