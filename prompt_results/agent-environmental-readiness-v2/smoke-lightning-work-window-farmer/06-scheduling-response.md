# 06 — Scheduling response

## Scope

Can the agent reschedule blocked work orders, and do they settle when the window
reopens?

## Source verification (`source-verified`)

- Work-order creation is gated for outdoor operations:
  `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` calls
  `workWindowGateForOrder(state, operation, trafficable || trafficOverride)`,
  where `workWindowOperationForOrder` maps `spray → spray`, `harvest → harvest`
  and everything else (`till`, `weed`, etc.) to `outdoor`.
- `spray_field` and `harvest_field` also gate before booking
  (`src/farmbench/tools/registry/field-work.ts`).
- Resume path: `src/farmbench/tools/registry/scheduler.ts` `activate_work_order`
  runs `autoResumeDecision` for paused orders; `resumeContextFor` supplies
  `workWindow: workWindowGate(state, 'outdoor')` and
  `observed: observedConditionsForOrder(...)` (which includes
  `observedWorkWindow(state)`).
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` holds a
  paused order with `SMOKE_RESTRICTED` / `LIGHTNING_WINDOW` /
  `FIELD_NOT_TRAFFICABLE`, exposes `enablingTool` and `restartDelayHours`, and
  computes `resumeAfterTick`; the scheduler's automatic resume passes also
  consult `workWindowGateForDispatch`.
- `ResumeConditions` supports `smoke_index_max` and `lightning_clear`, evaluated
  by `resumeConditionsMet` against `observedWorkWindow`.
- `get_night_resume_plan` (phase `N`) returns the plan plus the cached gate and
  alerts.

## Runtime probe (`runtime-probed`)

Seed `1`:

- Open day 2: create a till order (`start_work_order`), configure
  `row_crop_tractor_150` + `chisel_plow_12ft` (`configure_machine`), activate with
  `W-owner` → `OK`, order `active`.
- `pause_work_order` → `paused_operator`. Pin to smoke-closed day 3:
  `activate_work_order` → `SMOKE_RESTRICTED` (`action: hold`, reason
  `work window closed: SMOKE_RESTRICTED`, order stays paused).
- Pin to open day 5: `activate_work_order` → `OK`, order `active`.
- New bookings on closed day 3 (`start_work_order` till/weed, `spray_field`,
  `harvest_field`) are refused (`SMOKE_RESTRICTED` /
  `WORK_WINDOW_CLOSED`), as in [03-smoke-gating.md](03-smoke-gating.md).
- **But**: a till order already `active` on day 2, pinned to smoke-closed day 3
  and ticked with `end_phase`, remained `active` and progressed from `0%` to
  `72.7%` remaining distance with no pause or notice.

## What works

- Blocked work cannot be *booked* on a closed day; the refusal names the code,
  reason, day, restart delay and enabling tool.
- A paused order cannot be resumed while the window is closed, and it resumes
  successfully once the window reopens.
- `get_night_resume_plan` exposes the same verdict for night planning, and
  `ResumeConditions` lets an agent add `smoke_index_max` / `lightning_clear`
  gates of its own.

## What is broken or missing

1. **In-flight active orders continue through a closed window (High).** The
   active-order tick loop (`src/farmbench/engine/scheduler/index.ts`, ~860–1120)
   and the queued auto-dispatch loop (~1240–1330) never call
   `workWindowGateForDispatch`; the gate is only used in the two resume paths
   (~1844 and ~1946). Neither smoke nor lightning pauses an active order.
2. **Queued orders can also auto-start on a closed day (High).** The queued
   dispatch loop checks trafficability/infrastructure only, so an order queued
   for capacity can begin on a smoke/lightning day.
3. **`plant_field` and `fertilise_field` skip the gate (Medium).** Verified
   runtime for `plant_field`; source-verified for `fertilise_field` — see
   [findings-and-fixes.md](findings-and-fixes.md) F4.
4. **`pause_work_order` defaults to an operator pause** when only a free-text
   `reason: 'weather'` is supplied (the probe produced `paused_operator`); the
   tool requires the explicit `kind` to get `paused_weather`. This is a usability
   papercut for a work-window farmer.

## How to fix it

- In the scheduler's active tick loop, before advancing an order, compute
  `const gate = workWindowGateForDispatch(state, order, field, completedClock)`
  and, when `gate.code !== 'OK'`, `pauseWorkOrder(order, 'weather', gate.code,
  completedClock.day, completedClock.yearIndex)` and emit a notice with
  `gate.enablingTool`. Mirror the hold in the queued dispatch loop (skip/queue
  while the gate is closed).
- Add `workWindowGateForOrder` to the `plant_field` and `fertilise_field`
  handlers.
- Have `pause_work_order` infer `pausedKindForReason(reason)` when `kind` is
  omitted so a weather reason produces `paused_weather`.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **pause/resume gating works; in-flight and queued settlement do not
  respect the window**

