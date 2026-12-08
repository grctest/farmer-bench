# Stage 4 - Alerts and windows

`transplantAlerts` publishes readiness and expiry with the next enabling tool, and a missed window fails non-destructively.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `transplantAlerts` is exported and consumed by `manage_greenhouse action=status` (`greenhouse.ts:268`) and the observe view (`observe-views.ts:4083`). |
| Reachable | pass | Runs for any batch within 3 days of ready or with health < 90 (`transplants.ts:483-490`). |
| Executed | pass | Pure read; no state mutation. |
| Effective | pass | Message, severity, `requires` and `enablingTool` distinguish expired / health concern / ready now / not yet ready (`transplants.ts:501-526`). |
| Observable | pass | Alert `id = transplant:<batchId>`; severity high/medium/low (`transplants.ts:502-511`). |
| Settled | pass | Missed window is non-destructive: `useTransplantBatch` returns `TRANSPLANT_EXPIRED` and leaves state unchanged (`transplants.ts:374-380`); the batch is only pruned on a later `raiseTransplants` (`transplants.ts:263-266`). |
| Repeatable | pass | Expired batch can be re-raised. |

## Full trace

- Public tool / action: `manage_greenhouse action=status` (`greenhouse.ts:268`), plus observe view.
- Registration / availability: `greenhouse` tool entry; alert reachable while a batch exists.
- Handler: `transplantAlerts(state)` (`transplants.ts:474`).
- Engine mutation: none (read-only).
- Scheduler / Night caller: none required.
- Persisted state / invariants: reads `extendedSystems.transplants.batches` and `state.clock`.
- Observation / alert: the alert objects themselves.
- Ledger / NAV: none.
- Source symbol: `src/farmbench/engine/transplants.ts#transplantAlerts`.
- Evidence class: source-verified.

## Notes

- `TRANSPLANT_NOT_READY` points at `manage_greenhouse action=climate`, and `TRANSPLANT_EXPIRED` points at `raise_transplants` (`transplants.ts:367-380`) - both are real tools.
- Minor friction F102-L2: an expired batch's enabling tool `raise_transplants` prunes the batch instead of recovering it, so the alert's "call raise_transplants" can read as a recovery hint when it is really a write-off-and-restart hint.
