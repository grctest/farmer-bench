# Stage 6 — Carry-over

**Header:** seed `1` (declared, not executed) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only audit, runtime not re-probed.

**Stage verdict: Partially functional.** Pause/resume semantics are real and
fail-safe: TTL cancels, machine holds expire, operator pauses require an explicit
manual resume, and resume re-binds a qualified operator. The defects are at the
edges: the provider schema omits the documented `workOrderId` spelling on two of
the four carry-over tools (AS-13), and `advance_one_day` is registered in the
labor group rather than with the clock tools (AS-14).

## Evidence matrix

| Gate | Public tool / action | Schema & registration | Handler (source symbol) | Engine mutation / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed / Executed | `set_resume_conditions` | `schedulerToolEntries` order 44, scheduler, `M/A/E`; per-tool arg keys at `input-schema-fallbacks.ts` include `conditions`, `workOrderId`, `work_order_id` | `schedulerToolEntries` handler → `setResumeConditions` / `clearResumeConditions` | Writes `order.resumeConditions` | Closed key set `min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`, `lightning_clear`; numeric ranges bounded by `parseResumeConditions` | `get_work_order_resume` reports the gates | None | source-verified | Functional |
| Exposed / Executed | `get_work_order_resume` | `schedulerToolEntries` order 43, phase `*`, `readOnly: true`; **no `workOrderId` in the generated schema** | Handler → `autoResumeDecision` with `resumeContextFor` | None | Reads pause age, window, field, observed conditions, work window | Returns `allowed`, `action`, `decisionCode`, `reason`, `sunkCostCents`, `autoCancelPausedDays` | None | source-verified | **Low defect (AS-13)** |
| Exposed / Executed | `resume_work_order` | `schedulerToolEntries` order 45, `M/A/E`; **no `workOrderId` in the generated schema** | Handler → `resumeWorkOrder`, `recordResume` | Clears pause, rebinds `operatorId`, updates `resumeTelemetry` | Requires paused status; refuses caller-observed conditions; `operatorQualifiedForOperation` (employed, available, specialty, shift cap); `resumableMachineFor` (owned, delivered, serviceable, unclaimed, capable) | `OPERATOR_EXHAUSTED` names reassignment; `NO_MACHINE`; TTL path cancels with `WEATHER_WINDOW_CLOSED` | None | source-verified | Functional with a schema defect (AS-13) |
| Exposed / Executed | `advance_one_day` | `laborToolEntries` order 47.15, labor domain, `M/A/E`; handler is a preview | `src/farmbench/runner/dispatcher.ts#invokeToolCore` owns the transition | Runs the normal phase cascade to the next morning; resets rounds, idempotency and failure locks | Refuses past `horizonEndAbsoluteDay` with `LIMIT_REACHED`; refuses at Night by phase | Returns `skippedDay` with `enablingTool: end_phase` | None | source-verified | Functional (AS-14 is placement only) |
| Executed | Night carry-over pass | `runScheduler` | `src/farmbench/engine/scheduler/index.ts` Night block | Ages pauses on absolute run days, cancels at 21 days, releases stale machines at 5 days, releases operators nightly, bumps overdue priority up to 7 times, cancels at 21 overdue days | `cancelWorkOrder` on TTL keeps field id; notices bounded | `STALE_PAUSED_ORDER`, `OVERDUE_ORDER`, `WORK_ORDER_PAUSED` | None | source-verified | Functional |
| Effective | automatic resume | Same pass | `autoResumePlan` + `applyResumeDecisionPlan`; `resumeWeatherPausedOrders` | Weather and zone-blocked pauses auto-resume when gates clear; operator pauses hold except machine-breakdown recovery | `allowOperatorResume` is **not** set on the automatic path, so a manual pause stays paused until the agent acts or TTL cancels | `get_night_resume_plan` (phase `N`) publishes the plan and enabling alerts | None | source-verified | Functional |
| Recoverable | pause after a strategy switch | `pause_work_order`, `resume_work_order`, `activate_work_order` | Handlers | Manual resume path sets `allowOperatorResume: true`, so an operator pause is recoverable by the agent | TTL and window checks still apply | Rejections name the reason | None | source-verified | Functional |
| Repeatable | second pause/resume cycle | Same tools | Same | Telemetry accumulates (`resumeCount`, `idleWhilePausedHours`, `priorityOverrides`, `plannedResumes`) | Bounded counters | `get_action_capacity` publishes the telemetry | None | source-verified | Functional |

## Trace

1. **Pause.** `pause_work_order` maps the reason to a pause kind. Weather and
   zone-blocked pauses release the operator but keep the machine; an operator
   pause keeps both. `pausedDay`/`pausedYearIndex` start the TTL.
2. **Gates.** `set_resume_conditions` validates a closed key set and agronomic
   ranges, then stores the gates on the order. The gates are read only when a
   resume is attempted (`resumeConditionsMet`); an order without gates is
   limited by its window and bindings only.
3. **Read.** `get_work_order_resume` with an order id re-validates it against
   real state and returns the decision, including a `predictedClearTick` from
   the seven-day forecast on the capacity readout. A non-paused order returns
   `not_paused` rather than pretending.
4. **Resume.** `resume_work_order` requires a paused order, refuses
   caller-supplied observed conditions, requires an operator, runs the same
   qualification gate as a fresh activation, re-validates the resume decision
   (with `allowOperatorResume: true` because this is a manual call), and only
   then rebinds the operator. A TTL-expired or closed-window order is cancelled
   instead, with the reason reported.
5. **Night.** The carry-over pass ages every pause, cancels at the cap, releases
   stale machines and nightly operators, bumps overdue priority, and plans
   automatic resumes. Weather/zone pauses can come back automatically; an
   operator pause deliberately cannot.
6. **Advance.** `advance_one_day` runs the full cascade to the next morning
   through the dispatcher, not the handler. The horizon guard rejects it on the
   last day with `LIMIT_REACHED` and `enablingTool: end_phase`.
7. **Recovery after a pivot.** A strategy switch that pauses an order is
   recoverable while the window is open: clear or relax the gates, reassign the
   operator if needed, then resume. The one caveat is AS-05: firing the bound
   hand creates an invalid operator reference before the resume can fix it.

## Stage findings

- **AS-13 (Low)** `resume_work_order` and `get_work_order_resume` omit the
  documented `workOrderId` alias from their provider schemas.
- **AS-14 (Low)** `advance_one_day` lives in the labor registry group.
