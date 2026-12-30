# 06 — Carry-over

## Evidence header

- Seed `--seed 1` (planned), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.
- Evidence class: `source-verified` (no runtime probe).

## Scope

`set_resume_conditions`, `resume_work_order`, `get_work_order_resume`, `advance_one_day`; trace
`autoResumeDecision`, paused/overdue orders, Night automation, and whether old enterprises keep
incurring costs after a pivot.

## End-to-end trace

| Tool / action | Registration / schema | Availability | Handler → engine mutation | Tick / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV |
|---|---|---|---|---|---|---|---|
| `set_resume_conditions` (M/A/E) | `scheduler.ts` order 44; `workOrderId` aliases, `conditions`, `action: 'clear'` | always (phase M/A/E) | `setResumeConditions(order, input)` → `parseResumeConditions` (closed key set, bounded numeric ranges, boolean `lightning_clear`); `clearResumeConditions` for `action: 'clear'`; **does not require the order to be paused** (F15-05) | scheduler resume path reads `order.resumeConditions` | `state.workOrders[].resumeConditions` | `get_work_order_resume` reports `action`/`decisionCode`/`reason` | none |
| `get_work_order_resume` (any) | `scheduler.ts` order 44/1181; `workOrderId` or legacy `pausedKind`/`windowOpen` | always, readOnly | for a real order calls `autoResumeDecision(order, resumeContextFor(state, order, resumeSeed(context)))` | same decision as scheduler | no mutation | returns `allowed`, `action` (`resume`/`hold`/`cancel`), `decisionCode`, `reason`, `sunkCostCents`, `autoCancelPausedDays` | none |
| `resume_work_order` (M/A/E) | `scheduler.ts` order 45; `workOrderId`, `machineId`, `operatorId` | phase M/A/E | verifies paused status, rejects caller-observed field conditions, validates `operatorQualifiedForOperation`, calls `autoResumeDecision`, revalidates `resumableMachineFor` (serviceable, unclaimed, capable) | scheduler then dispatches the resumed order in the next tick | `state.workOrders` status → active; `assertWorkOrders` checks bindings | returns `OPERATOR_EXHAUSTED` / `NO_OPERATOR` / `NO_MACHINE` / `WEATHER_WINDOW_CLOSED` with reason | fuel/wear arise on dispatch only |
| `advance_one_day` (M/A/E) | `labor.ts` order 47.15; no args | phase M/A/E | handler is a no-op `{code:'OK', data:{phase,day}}`; `dispatcher.ts` intercepts `advance_one_day` and runs the full phase cascade to the next morning, clearing reflection/idempotency state; `LIMIT_REACHED` at the horizon | drives all tick systems on each phase | state advances through normal `endPhase` | returns the new phase/day, `skippedDay` descriptor | settlements happen at each phase/Night |
| `autoResumeDecision` | `carry-over.ts#autoResumeDecision` | internal | order: past 21-day cap or closed window → `cancel`; work-window hold (smoke/lightning/trafficability) → `hold` with enabling tool; operator pauses hold unless `allowOperatorResume`; missing observed conditions hold; unmet gates hold; else resume | scheduler `resumeWeatherPausedOrders` and `get_work_order_resume` | `isPastAutoCancelThreshold` shared by night stale-cancel and resume | emits `WORK_ORDER_PAUSED` notices | `applyResumeCancel` records sunk cost |
| Night automation | `createSchedulerSystem` Night pass → `runNightAutomations` after scheduler? (scheduler runs `runNightAutomations` first, then stale-cancel, then dispatch) | run config | `automation.ts#runNightAutomations` proposes/executes serviced rules; `pausedOrderCarryover` cancels paused orders past `AUTO_CANCEL_PAUSED_DAYS = 21` and releases idle operators/stale machines | Night tick | `extendedSystems.automation.rules`; notices | `AUTOMATION_RULE_ADVISORY`, `needs_activation` notices | automation fuel/electricity costs when it runs |

## Old-enterprise costs after a pivot

- Paused work orders incur no fuel/wear; fuel and wear post only when the scheduler advances an
  order (`scheduler/index.ts` fuel/wear posting on progress).
- Recurring costs that do persist after a partial exit: lease rent (`contractedLeaseRentCents`
  in obligations) remains until the lease ends; wages remain payable (`wagesPayableCents`) after
  `fire_worker`; a retired livestock enterprise leaves `herd_work` work orders and automation
  rules behind (F15-02), so their stale state persists even though the herd is gone.
- `pausedOrderCarryover.enabled === false` disables pause/auto-cancel carry-over (explicit opt-out).

## Stage assessment

- **Exposed** — pass: four tools registered; `get_work_order_resume` is read-only.
- **Reachable** — pass: resume gates are optional and the read API evaluates the same decision the
  scheduler uses.
- **Executed** — pass: `resume_work_order` revalidates operator qualification and machine
  capability before rebinding; `set_resume_conditions` parses a closed set.
- **Effective** — pass: resumed orders re-enter `runScheduler` dispatch; `advance_one_day` runs the
  real phase cascade.
- **Observable and recoverable** — pass: `get_work_order_resume` exposes `action`/`reason`;
  `autoResumeDecision` names enabling tools for smoke/lightning/trafficability holds.
- **Settled and durable** — pass: pause/resume/cancel transitions persist and survive ticks.
- **Repeatable and economical** — loop repeatable in source; economic result unverified.

## Findings surfaced here

- **F15-05 (Low)**: `set_resume_conditions` does not require a paused order and its description
  omits `smoke_index_max` / `lightning_clear` (see
  [findings-and-fixes.md](findings-and-fixes.md)).

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: carry-over supported in source; economic result unverified
