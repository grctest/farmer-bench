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
