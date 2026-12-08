# Verification — records-logbook farmer

## What was verified

- `src/farmbench/engine/operations-log.ts` read in full (entry model, filing, auto-log,
  due records, coverage, alerts, missing-record pricing).
- Live callers of `recordCompletedWorkOrder` (`scheduler/index.ts:2345`) and
  `withAutoRecordedWorkOrders` (`registry/scheduler.ts:1118`) via rg; `executeCommand`
  confirmed intentionally unwired (`commands.ts:1-4`, `validity/authority-map.ts:22-26`).
- `src/farmbench/engine/compliance.ts:316-495` (filing sweep once-only markers, annual
  audit).
- `assertOperationsLogState` is wired into `assertStateInvariants`
  (`state/invariants.ts:147`).

## What was NOT verified

- Runtime behaviour of filing/verification paths (not re-probed).
- Full `sweepMmpDeadlines` and `auditComplianceFilings` bodies beyond the shown window.
- 365-day complete-record vs deliberate-gap economics.

## rg queries used

- `recordCompletedWorkOrder|withAutoRecordedWorkOrders|executeCommand|autoLoggedEntries`
- `export function evaluateComplianceFiling|export function sweepComplianceFilings|export function auditComplianceFilings|export function sweepMmpDeadlines`
- `assertOperationsLogState`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | M-38-1, L-38-A, L-38-B |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | M-38-1 carried from the prompt's open list |

## Fixed setup

seed 42, current ruleset, opening scenario `standard diversified farm`, horizon 365 days,
runtime **not re-probed**.

## Enhancement pass

**Re-verified (source-verified):**

- M-38-1 at `operations-log.ts:258-284`: the free-form branch (`workOrderId === undefined`) matches
  on action + `targetId` only (`:268-274`), so one entry clears every matching completed order.
- L-38-A at `operations-log.ts:75-85` (`appendOperationsLogEntry` capped at 120) and `:292-309`
  (`operationsLogCoverage`): eviction can make a retained completed order due again.
- L-38-B at `operations-log.ts:120-139` (present set only for entries with `workOrderId`) and
  `:153-165` (`recordCompletedWorkOrder` dedupes by `workOrderId` only): a manual entry does not
  suppress a machine entry.
- Live wiring re-checked: `recordCompletedWorkOrder` from `engine/scheduler/index.ts:2345`,
  `withAutoRecordedWorkOrders` from `tools/registry/scheduler.ts:1118`; `executeCommand`
  intentional-unwired (`engine/commands.ts:1-4`, `validity/authority-map.ts:22-26`).
- NEW-01: `fileOperationsLog` checks existence and operation only (`operations-log.ts:209-223`);
  `records.ts:24-52` forwards `workOrderId` unvalidated.

**What could not be re-verified:** runtime filing/verification behaviour and 365-day
complete-record vs deliberate-gap economics; runtime was not re-probed (no probe authorized).

**Queries used:** `grep` for `recordCompletedWorkOrder|withAutoRecordedWorkOrders`,
`executeCommand`; direct reads of `engine/operations-log.ts` (all 324 lines),
`tools/registry/records.ts`.

**Evidence classes:** source-verified for all four findings; committed-artifact: none;
runtime-probed: none; historical: M-38-1 (carried from the prompt's open list and re-derived).
