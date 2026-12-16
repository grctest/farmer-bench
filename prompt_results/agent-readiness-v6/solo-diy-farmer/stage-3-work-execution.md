# Stage 3 - Work execution

Goal: one-person capacity is neither silently supplemented nor deadlocked; round budgets do not truncate required work.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `start_work_order`/`activate_work_order` with `machine_id` + `operator`, `get_action_capacity`, `verify_field`, clock tools | committed-artifact |
| Reachable | pass | only the owner exists at opening; `capacityResourcesForState` derives crew `1 + employed` = 1 | committed-artifact |
| Executed | pass | `runScheduler` binds the owner when qualified and leaves the order queued/paused otherwise | committed-artifact |
| Effective | pass | `operatorQualifiedForOperation` enforces CDL and fatigue; `availableOperatorIds` grants the owner room only inside the bands | source-verified (`scheduler/index.ts:1980-2010`) |
| Observable / recoverable | pass | `OWNER_HOURS_EXCEEDED` names `end_day`; `OPERATOR_EXHAUSTED` names rest; work-order diagnostics in phase commit | source-verified (`registry-work-order-activation.ts:300-313`) |
| Settled / durable | pass | owner labour is unpriced (`OWNER_LABOR_COST_CENTS_PER_HOUR` 0) and settles through the Night wellbeing advance | committed-artifact |

## Trace

- Tools: `activate_work_order`, `start_work_order`, `get_action_capacity`, `verify_field`, `end_phase`, `advance_one_day`, `reflect`, `end_day`.
- Owner symbols: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (343), `#schedulableCrewSlots` (759); `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/runner/phase-controller.ts#parseSleepRequest`, `#MAX_END_DAY_TRANSITIONS`.
- Persisted state: `state.workOrders`, `extendedSystems.wellbeing.workedHoursToday`.
- Invariants: owner hours clamped to a 24-hour physical day.
- Ledger/NAV: none for owner hours.

## Findings

None at this stage; the hour-cap asymmetry is reported under stage 4.
