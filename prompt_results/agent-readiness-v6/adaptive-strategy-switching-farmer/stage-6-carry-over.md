# Stage 6 — Carry-over

Stage verdict: **Fully functional by source**.

## Scope

`set_resume_conditions`, `resume_work_order`, `get_work_order_resume`, `advance_one_day`; paused/overdue orders and Night automation.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `set_resume_conditions`, `resume_work_order`, `get_work_order_resume`, `advance_one_day`; paused/overdue orders and Night automation. | source-verified |
| Reachable | Scheduler tools (scheduler.ts#schedulerToolEntries), `advance_one_day` (labor.ts:871). | source-verified |
| Executed | Registered once each; resume requires explicit conditions and state-derived capacity. | source-verified |
| Effective | `autoResumeDecision` is called by the night scheduler, the scheduler tool and carry-over helper (carry-over.ts:651). | source-verified |
| Observable/recoverable | Paused orders surface alerts naming repair/activation enabling tools. | source-verified |
| Settled/durable | No duplicate charge on resume; cancel leaves sunk costs in the ledger. | source-verified |
| Repeatable/economical | Pause an order with a breakdown, repair the machine, then resume; assert capacity is re-derived and the order completes once. / Resume without conditions or with an unqualified operator; assert a specific rejection with no partial work. | source-verified |

## Complete trace

- **Public tool / action and schema:** `set_resume_conditions`, `resume_work_order`, `get_work_order_resume`, `advance_one_day`; paused/overdue orders and Night automation.
- **Registration and availability predicate:** Scheduler tools (scheduler.ts#schedulerToolEntries), `advance_one_day` (labor.ts:871).
- **Handler:** Registered once each; resume requires explicit conditions and state-derived capacity.
- **Engine mutation:** `autoResumeDecision` is called by the night scheduler, the scheduler tool and carry-over helper (carry-over.ts:651).
- **Scheduler / Night caller:** Night scheduler advances resumable orders; old domains keep incurring costs only while their records exist.
- **Persisted state and invariants:** Resume conditions persist on work orders and pass scheduler invariants.
- **Observation / alert:** Paused orders surface alerts naming repair/activation enabling tools.
- **Ledger / NAV / settlement:** No duplicate charge on resume; cancel leaves sunk costs in the ledger.

Exact source symbols: src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions; src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision; src/farmbench/engine/scheduler/index.ts#runScheduler; src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries.

## Positive path

Pause an order with a breakdown, repair the machine, then resume; assert capacity is re-derived and the order completes once.

## Negative / guard path

Resume without conditions or with an unqualified operator; assert a specific rejection with no partial work.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
