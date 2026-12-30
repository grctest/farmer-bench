# Stage 5 — Rest and resume

**Scope:** sleep/Night settlement, carry-over, `autoResumeDecision`, repair/weather recovery,
`activate_work_order`; orders surviving a rest day; operator pauses never auto-resuming; stale
orders cancelling with honest sunk costs; owner resuming without hiring.

**Stage status: Partially functional** — state-machine and cancellation are sound; sunk-cost
reporting is inert (SOLO-06) and the primary solo recovery hint is crew-oriented (SOLO-04).

## Evidence matrix

| Gate | Check | Source evidence | Class |
|---|---|---|---|
| Exposed | `get_work_order_resume` (43, read-only), `set_resume_conditions` (44), `resume_work_order` (45), `activate_work_order` (12) | `src/farmbench/tools/registry/scheduler.ts:1181`, `:1252`, `:1317`, `:393` | source-verified |
| Exposed | carry-over block in observation (`carryover.orders[]`) | `src/farmbench/engine/observe.ts:5212`–`5250` | source-verified |
| Reachable | `availableToolsForState` — resume tools have no crew/state predicate | `registry.ts:1092` | source-verified |
| Executed | `autoResumeDecision`: cap → work window → window open → plow obligation → operator-pause refusal → resume gates → operator availability | `carry-over.ts:658`–`750` | source-verified |
| Executed | `autoResumeDecision` returns `cancel` only for `WEATHER_WINDOW_CLOSED`; both cancel branches carry `sunkCostCents: 0` | `carry-over.ts:674`–`690`, `:712`–`720` | source-verified |
| Executed | `applyResumeCancel` cancels, restores transplant batch, posts `losses`/`cash` only when cost > 0, emits notice | `carry-over.ts:770`–`815` | source-verified |
| Executed | Scheduler auto-resume loop only handles `paused_weather` + `paused_zone_blocked`; `paused_operator` is never auto-resumed | `scheduler/index.ts:1795`–`1875` | source-verified |
| Executed | Stale paused order whose machine hold expired can be rebound (`reassignStaleMachine`) | `scheduler/index.ts:1758`–`1788`; `carry-over.ts:430`–`470` | source-verified |
| Executed | Night stale-cancel path calls `autoResumeDecision` + `applyResumeCancel` | `scheduler/index.ts:2225`–`2250`, `:2375` | source-verified |
| Executed | `AUTO_CANCEL_PAUSED_DAYS = 21`; `isPastAutoCancelThreshold` shared by Night and read paths | `carry-over.ts:110`, `:118`–`121` | source-verified |
| Executed | Repair auto-resumes paused orders recorded on the broken machine (`pausedWorkOrderIdsForMachine`) | `machinery-system.ts` completion pass | source-verified |
| Effective | Operator pause is never auto-resumed even after a rest day; owner resumes via `resume_work_order`/`activate_work_order` with `W-owner` | `carry-over.ts:729`–`738` | source-verified |
| Effective | Resume gates (`resumeConditions`) are evaluated from engine-derived `observedConditionsForOrder`, never caller values | `registry/scheduler.ts:1350`–`1355`; `carry-over.ts#resumeConditionsMet` | source-verified |
| **Defect** | `sunkCostCents` is always 0 from both cancel branches and has no non-zero engine producer; a canceled order reports a zero cost even when seed/inputs were spent | `carry-over.ts:682`, `:717`; `validity/exploits.ts:504` | source-verified |
| Observable | `get_work_order_resume` returns `allowed`, `action`, `decisionCode`, `reason`, `sunkCostCents`, `autoCancelPausedDays` | `scheduler.ts:1212`–`1245` | source-verified |
| Observable | Carry-over view publishes `pausedDays`, `machineHoldRemainingDays`, `overdueDays`, `autoCancelDays`, `windowOpen`, `nextEnablingTool` | `observe.ts:5225`–`5245` | source-verified |
| Observable | Paused-order alert for `operator_exhausted` names `rest_worker`/`delegate_work_order` (bad for solo) | `observe-views.ts:7485`–`7505` | source-verified |
| Settled/durable | Cancel mutates order status to `cancelled`, posts ledger only when cost>0, leaves persisted seeds; survivors persisted in `state.workOrders` | `carry-over.ts:770`–`815` | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool / action | `end_phase` (sleep), `get_work_order_resume` (pre-check), `resume_work_order`, `activate_work_order`, `set_resume_conditions`, `cancel_work_order` |
| Schema | `resume_work_order` requires `workOrderId`; optional `machineId`/`operatorId`; `resumeConditions` closed key set (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`, `lightning_clear`) |
| Registration / availability | scheduler group, `M/A/E`; read gate `*` |
| Dispatcher | validates args; rejects caller-observed conditions in `resume_work_order` |
| Handler | `resume_work_order` → `autoResumeDecision` → `applyResumeCancel` or `activateOperationWorkOrder` |
| Engine mutation | order status, machine binding, ledger on cancel, notice |
| Scheduler / Night caller | `runScheduler` resume loop; Night sweep around `scheduler/index.ts:2225`–`2375` |
| Persisted state & invariants | `workOrders[].status`, `pausedReason`, `pausedDay`, `pausedYearIndex`, `resumeConditions`, `machineId`; `notices`; ledger balanced |
| Observation / alert | `carryover` block, `work_order` alerts, `WEATHER_WINDOW_CLOSED` notice |
| Ledger / NAV | cancel posts `losses`/`cash` only for cost > 0 (currently never) |
| Source symbol | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `#applyResumeCancel`; `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Evidence class | source-verified |

## Persona-specific observations

- **Orders survive a rest day when conditions permit.** Rest days are not a separate state
  transition (there is no "rest" tool); the owner simply does not bind new work and advances the
  clock. Paused weather/zone orders are re-validated and can auto-resume; a paused operator order
  stays paused until the owner explicitly re-binds it. Because the owner is exempt from worker
  certification gates, `resume_work_order` with `W-owner` never requires a hire.
- **Operator pauses do not auto-resume.** `paused_operator` is excluded from
  `resumeWeatherPausedOrders`, and `autoResumeDecision` returns `hold/WORK_ORDER_PAUSED` for it
  unless `allowOperatorResume === true` (never set on the scheduler path).
- **Stale cancel is honest about time, not about cost.** The 21-day cap, window-closed cancel and
  `WEATHER_WINDOW_CLOSED` notice are specific and non-destructive; but `sunkCostCents` is always
  0 and no engine function computes a cost for a cancelled order. The artifact in
  `src/farmbench/validity/exploits.ts` (`stale_pause`, expected "auto-cancelled with sunk cost")
  injects an assumed `sunkCostCents: 80_000` rather than exercising an engine producer.

## Gate summary

- **Exposed:** yes.
- **Reachable:** yes.
- **Executed:** yes.
- **Effective:** partial — resume gates/cancellation effective; sunk cost inert.
- **Observable & recoverable:** yes for state/codes; SOLO-04 text defect remains.
- **Settled & durable:** yes (balanced ledger, persisted orders).
- **Repeatable & economical:** resumable without hiring; no phantom crew.

