# Stage 3 — Work execution

**Scope:** `start_work_order` / `activate_work_order` with only the owner as operator,
`get_action_capacity`, qualification gates, `verify_field`, `manage_*` chores, `end_phase`,
`advance_one_day` for a full-day cascade, `reflect`, `end_day` only to close reflection.
Prove one-person capacity is neither silently supplemented nor deadlocked and that round
budgets do not truncate required work.

**Stage status: Partially functional** — the solo path executes, but owner-hour accounting is
materially wrong (SOLO-05).

## Evidence matrix

| Gate | Check | Source evidence | Class |
|---|---|---|---|
| Exposed | `start_work_order` (`order 10`, `phase: 'M/A/E'`) | `src/farmbench/tools/registry/scheduler.ts:347` | source-verified |
| Exposed | `activate_work_order` (`order 12`, `phase: 'M/A/E'`) | `src/farmbench/tools/registry/scheduler.ts:393` | source-verified |
| Exposed | `pause_work_order` (13), `cancel_work_order` (14), `resume_work_order` (45) | `scheduler.ts:462`, `:508`, `:1317` | source-verified |
| Exposed | `verify_field` (`fieldWorkToolEntries`) and `manage_*` chore tools (`animal-care`, `livestock`, `herd-work`, `workforce`) | `src/farmbench/tools/registry/field-work.ts:251` | source-verified |
| Exposed | `end_phase`, `end_day` (79), `reflect` (80) | `src/farmbench/tools/registry/clock.ts:10`–`120` | source-verified |
| Exposed | `advance_one_day` (`order 47.15`, `phase: 'M/A/E'`) | `src/farmbench/tools/registry/labor.ts:867` | source-verified |
| Reachable | Work-order creation is reachable with `operatorId: 'W-owner'`; owner is accepted as an operator | `registry-work-order-activation.ts:316`–`327` | source-verified |
| Reachable | `capacityResourcesForState` derives `crew = 1 + employed` (solo = 1, no phantom crew) | `src/farmbench/engine/scheduler/capacity.ts:350`–`390` | source-verified |
| Reachable | `schedulableCrewSlots`/`crewSlotsAfterReserves` returns 1 productive slot when hours survive the reserve | `capacity.ts:764`, `phaseCapacity:470` | source-verified |
| Executed | `activate_operation_work_order` binds machine/operator, or queues with `queuedReason: 'phase_capacity'` + `enablingTool: 'end_phase'`; never silently drops | `registry-work-order-activation.ts:143`–`1300` | source-verified |
| Executed | Owner operator gates: `OPERATOR_EXHAUSTED` at fatigue ≥ 90 or score < 30; `OWNER_HOURS_EXCEEDED` when `ownerHoursAfterBinding > 12` | `registry-work-order-activation.ts:328`–`362` | source-verified |
| Executed | Qualification: `operatorQualifiedForOperation`; owner exempt from certifications; spray PPE, CDL, axle, label gates apply to owner too | `registry-work-order-activation.ts:485`–`700` | source-verified |
| Executed | Scheduler per-tick progress: `runScheduler` progresses active orders, re-checks operator exhaustion, machine capability, trafficability, stop rules, then `advanceWorkOrder` | `src/farmbench/engine/scheduler/index.ts:662`–`1200` | source-verified |
| Effective | `advanceWorkOrder(...)` mutates order progress/status; completes produce settlement via `applyHarvestCompletion` etc. | `scheduler/index.ts:1095`–`1160` | source-verified |
| Effective | Owner hours seam: `advanceOwnerWellbeingTick` adds `hoursByOperator`; `orderHoursByOperator` books **2 h per active order per phase tick** (`HOURS_PER_ORDER_PHASE_TICK`) | `src/farmbench/engine/labor-system.ts:410`–`455`, `:610`–`660`; `labor.ts:547` | source-verified |
| **Defect** | Scheduler progresses up to the phase window budget (`fieldHours`, ~6 h morning / 5 h afternoon / 4 h evening) per crew slot, while the owner-hours seam books only 2 h per active order per tick; the per-tick path never compares against the 12 h cap | `capacity.ts#phaseCapacity:470`; `scheduler/index.ts:936`–`948`; `labor-system.ts:618`–`650` | source-verified |
| Observable | `get_action_capacity` reports `ownerHours*`, `schedulableCrew`, `queued`, `pausedOrders`, `pendingInputs` | `scheduler.ts:264`–`338` | source-verified |
| Observable | `OWNER_HOURS_EXCEEDED`/`OPERATOR_EXHAUSTED`/`PHASE_CAPACITY` are specific codes; queued result names `end_phase` | `registry-work-order-activation.ts:1130`–`1150` | source-verified |
| Settled/durable | Tick order advances phase first, then scheduler/agronomy/livestock/machinery/labor; invariants run at Night (or `validate: true`) | `src/farmbench/engine/tick.ts:36`, `assertStateInvariants` | source-verified |
| Budgets | Morning/afternoon/evening 10 rounds each, reflection 10, `MAX_ROUNDS_PER_DAY` 40; `end_phase`/`end_day` exempt from round exhaustion | `src/farmbench/engine/clock.ts:24`–`62`; `dispatcher.ts:1132`–`1150` | source-verified |
| Cascades | `advance_one_day` runs the full cascade in the dispatcher with `MAX_END_DAY_TRANSITIONS = 5` and horizon rejection | `dispatcher.ts:1540`–`1575`; `phase-controller.ts:20` | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool / action | `start_work_order` (proposal) → `activate_work_order` (bind) or `plant_field`/`harvest_field`/… directly (`requireRunnable: true`); `pause_work_order`, `cancel_work_order`, `resume_work_order`, `verify_field`; `end_phase` (+ `reflect`, `wake_in_days`), `advance_one_day`, `end_day` |
| Schema | work-order tools use `schemaWithExtraArgs`; require `machineId`+`operatorId` for activation; `end_phase` accepts `reflect:boolean`, `wake_in_days` 1–30, `interrupt: critical\|none` |
| Registration / availability | `schedulerToolEntries`, `fieldWorkToolEntries`, `clockToolEntries`, `laborToolEntries`; phase `M/A/E` for mutations; `clockToolEntries` `*`; `reflect` is phase `R` |
| Dispatcher | `invokeToolCore`: in night (non-interactive) mutations reject `PHASE_NOT_ALLOWED`; round budget exempts `end_phase`/`end_day`; `advance_one_day` also requires round budget; `end_day` outside reflection returns `NOT_IN_REFLECTION` (not a silent day skip); `end_phase` at the horizon returns `LIMIT_REACHED` |
| Handler | `activateOperationWorkOrder` (activation), `runScheduler` via tick system (`end_phase`/`advance_one_day`/`end_day` → `endPhase` → tick systems) |
| Engine mutation | work-order state, field crop stand, machine condition/fuel, inventory, ledger, wellbeing hours |
| Scheduler / Night caller | `endPhase` (facade) runs the full tick set; `runScheduler` also auto-resumes weather outages and re-checks operator fatigue |
| Persisted state & invariants | `state.workOrders[]` fields (status, progressPct, operatorId, machineId, resumeConditions, lastProgressHours), `extendedSystems.wellbeing.workedHoursToday`; invariants reject invalid `lastProgressHours` (`invariants.ts:1022`) |
| Observation / alert | `work_order` alerts; `WORK_ORDER_COMPLETE`, `WORK_ORDER_PAUSED` notices; `get_action_capacity` queue counts |
| Ledger / NAV | Work posts fuel/wear/inputs at completion; owner hours are unpriced (`OWNER_LABOR_COST_CENTS_PER_HOUR = 0`) |
| Source symbol | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState`, `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` |
| Evidence class | source-verified |

## Defect detail (SOLO-05, High)

`runScheduler` computes an order's hours from the phase window's crew budget
(`orderFieldHours = min(fieldHours, remainingCrewHours / availableSlots)`, see
`scheduler/index.ts:936`–`948`). For a solo farm (`crew = 1`), `phaseCapacity` gives
`crewHours = windowHours` (6 h morning, 5 h afternoon, 4 h evening), so an active owner order can
progress up to ~6 h in one morning tick. In the same tick, `createLaborSystem` builds
`orderHoursByOperator` with a constant `HOURS_PER_ORDER_PHASE_TICK = 2` per active owner order
(`labor-system.ts:618`–`650`) and `advanceOwnerWellbeingTick` adds that to `workedHoursToday`.
No per-tick owner-cap check exists in `runScheduler` (the only cap check is the binding gate
`ownerHoursAfterBinding > OWNER_OPERATOR_BANDS.maxHoursPerDay` in
`registry-work-order-activation.ts:348`–`362`, and the Night overtime band in
`availableOperatorIds`, `scheduler/index.ts:2000`–`2020`).

Consequences (source-derived arithmetic):

- A solo owner with one active order does up to ~15 h/day of field progress (6+5+4 window hours)
  while `workedHoursToday` records 6 h and never crosses `SUSTAINABLE_DAILY_HOURS` (10) or the
  Observation's recommended-rest threshold from this work.
- Pre-binding several owner orders is allowed up to `used + 2*(orders+1) ≤ 12` (e.g. six orders
  at `used=0`), then all of them keep progressing each tick without the cap re-check.
- Fatigue/slip therefore lag the farm's actual work pace, and the "sustainable hours" cost basis
  is understated.

## Gate summary

- **Exposed:** yes.
- **Reachable:** yes (solo owner is a first-class operator; no crew prerequisites).
- **Executed:** yes (binding, queueing, per-tick progress, completion, cascades).
- **Effective:** **partially** — the intended work mutates state, but the owner-hour constraint
  is not effective in the same units the scheduler uses.
- **Observable & recoverable:** yes for codes/queue (`PHASE_CAPACITY` → `end_phase`), with the
  SOLO-04 recovery-text defect recorded in Stage 5.
- **Settled & durable:** yes (tick order + invariants + ledger).
- **Repeatable & economical:** repeatable; owner hours unpriced by design.

