# Stage 2 — Pause creation

## Question

Does a breakdown or operator gap create a paused order with a running clock that the agent can later count against the TTL?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume` (line 39) says paused orders carry forward with bounded auto-cancel and explicit resume rules. `lat.md/tools.md#Observations` (last paragraph) says a `paused_operator` order with reason `machine breakdown` surfaces an alert naming both `repair_machine` and `activate_work_order`. `carry-over.ts:1-11` describes a paused order as persistent state with its machine held briefly and every resume re-validated.

## What works

- `pause_work_order` is registered and morning-available; its handler calls `pauseWorkOrder(order, 'operator', reason, state.clock.day, state.clock.yearIndex)` (`src/farmbench/tools/registry/scheduler.ts:283-324`, especially `:313-319`). The `pausedDay = state.clock.day` assignment starts the clock at creation, and `pausedReason` stores the operator's reason string.
- `pauseWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:527-550`) sets status `paused_operator` (operator kind keeps both bindings) and stamps `pausedDay`/`pausedYearIndex`. A seeded operator-gap pause in `probe-ops13.ts` showed `{status:'paused_operator', reason:'operator gap'}` with a live `pausedDay`.
- The engine also creates weather pauses when a field is not trafficable (`engine/scheduler/index.ts:389-398`), and a machine breakdown plus an out-of-service machine is observable via `get_observation`'s breakdown alert path (`observe.ts:1633-1635`).
- `isPaused` (`carry-over.ts:145-152`) recognizes all three pause kinds, and `pausedDays` (`:154-161`) computes `max(0, currentDay - pausedDay)` — the running clock the TTL is supposed to read.

## What is broken or missing for an AI agent

- **`pause_work_order` can only make operator pauses.** The handler hard-codes `'operator'` (`scheduler.ts:315`) and ignores any `kind` the caller supplies, so the agent cannot create the `paused_weather` / `paused_zone_blocked` kinds that the documented auto-resume path (`carry-over.ts#autoResumeDecision:359-375`, `index.ts#resumeWeatherPausedOrders`) actually acts on. This is recorded in `agent-extra-readiness/operations/carryover-resume-farmer/findings-and-fixes.md#F4`.
- **A "breakdown" pause is just a reason string.** `pause_work_order({reason:'machine breakdown'})` produces `paused_operator` with that label but does not actually mark the machine out of service; the agent cannot discover from the tool surface that a genuine breakdown requires a separate engine path.
- **The clock starts at the interactive day, but the night pass evaluates the just-ended day.** Because Night is non-interactive (probe: evening → next morning), a pause created on day D is first evaluated at the night of day D, i.e. age 0 the same day — which is correct, but the agent has no explicit tool that reports "days until TTL".

## Fix

1. Add a validated `kind: 'weather' | 'operator' | 'zone_blocked'` argument to `pause_work_order` and pass it to `pauseWorkOrder`; keep `'operator'` as the default. Add a seed-1 test that a tool-created weather pause is visible in `get_action_capacity.pausedOrders`.
2. Either bind a real machine fault when `reason === 'machine breakdown'` or reject that reason with an enabling-tool hint, so the label is not decorative.
3. Add `daysUntilTtl` (= `AUTO_CANCEL_PAUSED_DAYS - pausedDays(...)`) to `get_action_capacity.pausedOrders`, computed from the same constants.

## Evidence citations

`src/farmbench/tools/registry/scheduler.ts#pause_work_order:283-324`; `src/farmbench/engine/scheduler/work-orders.ts#pauseWorkOrder:527-550`; `src/farmbench/engine/scheduler/carry-over.ts#isPaused:145-152`, `#pausedDays:154-161`; `src/farmbench/engine/observe.ts:1633-1635`; `--seed 1` probes `probe-ops13.ts` (pause creation) and `probe-ops13b.ts` (breakdown pause state).
