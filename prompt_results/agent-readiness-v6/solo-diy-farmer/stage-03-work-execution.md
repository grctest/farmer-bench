# Stage 3: Work execution

Starting/activating orders with only the owner as operator, verifying qualification gates, and advancing days.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `start_work_order`, `activate_work_order`, `get_action_capacity`, `verify_field`, `end_phase`, `advance_one_day`, `reflect`, `end_day`. |
| Reachable | Verified | `activateOperationWorkOrder` computes the shared capability verdict (`registry-work-order-activation.ts`). |
| Executed | Verified (symbol) | `runScheduler` (`engine/scheduler/index.ts`); `invokeToolCore` enforces phase/round limits (`runner/dispatcher.ts`). |
| Effective | Partial | Owner is the only operator; fatigue multiplier floors at 0.5 (`capacity.ts:103-119`). |
| Observable | Verified (doc) | `ROUND_BUDGET_EXHAUSTED`, `PHASE_NOT_ALLOWED`, capacity snapshot. |
| Settled | Partial | Owner/contractor costs through `postLedgerEntry`; not re-probed. |
| Repeatable | Verified (doc) | Phase budgets: M 5 / A 4 / E 4 / Night 0, plus 3 reflection (`engine/clock.ts#PHASE_WINDOWS`). |

## Trace

- Public tool/action: as listed.
- Registration/availability: work-order and clock groups.
- Handler: `registry-work-order-activation.ts#activateOperationWorkOrder`, clock tools.
- Engine mutation: order status, progress, phase.
- Scheduler/Night caller: `runScheduler`, `advancePhase`.
- Persisted state/invariants: work orders, clock, worked hours.
- Observation/alert: capacity, round budget.
- Ledger/NAV: fuel/wear/labour.
- Source symbol: `src/farmbench/engine/scheduler/index.ts#runScheduler`.
- Evidence class: source-verified + committed-artifact.

## Verdict

Partially functional. One-person dispatch is structurally supported; a full-day cascade was not executed.
