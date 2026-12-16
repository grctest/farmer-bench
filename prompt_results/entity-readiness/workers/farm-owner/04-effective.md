# Stage 4 - Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Owner fatigue changes capacity | `fatigueCapacityMultiplier` reads persisted `wellbeing.fatigue/sleepDebt/stress`, floors at 0.5 (`src/farmbench/engine/scheduler/capacity.ts:106-127`) and feeds `capacityResourcesForState` (`:401`) | source-verified |
| Owner fatigue changes slip risk | `capacitySlipRisk` from the same wellbeing state (`capacity.ts:128-145`, `:402`); `slipForOperator` consumes it at dispatch (`scheduler/index.ts:210`, `:1114`) | source-verified |
| Owner labour is unpriced everywhere | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` and `ownerLaborCostCents` always returns 0 (`src/farmbench/engine/labor.ts:505`, `:645-650`) | source-verified |
| Owner skill factor is neutral | `workerSkillFactor` looks the id up in `labour.workers`; the owner is absent, so it returns `1` (`src/farmbench/engine/workforce.ts:1190-1196`) | source-verified |
| Supervision/review has effect | `verifyTask` stamps review state consumed by `settleWorkerPay` and `advanceDelegationNight` (`delegation.ts:266+`; `labor.ts:391-433`) | source-verified |

## Trace

- Public tool/action: `verify_task`, `delegate_work_order`, work-order tools.
- Registry entry: delegation and labour entries.
- Schema: task/worker ids plus review outcome.
- Availability predicate: employed worker required.
- Handler: `verifyTask`, `delegateWorkOrder`.
- Engine mutation: `taskAssignments[].reviewState`, `workerSeams`.
- Scheduler/Night caller: `advanceDelegationNight`.
- Persisted state/invariants: task review and worker seam.
- Observation/alert: `get_delegation_status`, notices.
- Ledger/NAV settlement: withheld pay through `settleWorkerPay`.
- Exact source symbols: `fatigueCapacityMultiplier`, `capacitySlipRisk`, `workerSkillFactor`.
- Evidence class: source-verified.

## Assessment

Partial. Fatigue and slip are effective, but the owner's own skill/performance never prices into settlement (OWN-A3), and the overtime band is economically inert because owner hours are unpriced.
