# Stage 4 — Scheduling

Question: does the scheduler refuse or reschedule blocked work, not just warn?

## Design intent

`lat.md/scheduler.md` and `lat.md/tool-domains.md#Work-order tools` describe activate/pause/resume lifecycle; `lat.md/weather.md#Work windows` says work-order owners use `workWindowGate`.

## What works (source-verified)

- `src/farmbench/engine/scheduler/index.ts#runScheduler` (`:599-2250`) checks each active order's field: if `field === undefined || (!field.trafficable && !trafficOverrideFor(order)) || infrastructureBlocksField(...)`, it calls `pauseWorkOrder(order, 'weather', reason, ...)` (`:824-840`), adds the order id to `paused`, and emits `WORK_ORDER_PAUSED` with `enablingTool: 'advance_one_day'` (`:844-849`). This is a real status mutation, not a warning.
- `resumeWeatherPausedOrders` (`:1328+`) rebinds stale paused orders to free machines and reactivates them when conditions clear; further trafficability checks occur at `:1072` and `:1432/:1490`.
- `src/farmbench/engine/machinery-system.ts` pauses active orders whose field recently froze (`soilTrafficabilityReason(...) === 'frozen'`, `:256-265`) with a `frozen_ground` notice (`:494-498`).
- `src/farmbench/engine/coop-system.ts:789,1019-1026` applies the same block to contractor bookings.

## What is broken / missing for an AI agent

- The gate reads `field.trafficable` (a persisted boolean written by agronomy, `agronomy.ts:1058`) rather than calling `isTrafficable(field.soil)` at activation. A state created by a tool sequence without an intervening agronomy tick retains `trafficable: true` (`scenario.ts:501` sets it true at opening), so blocked work can progress.
- `pauseWorkOrder(..., 'weather', ...)` conflates saturated soil, frozen soil, flood and infrastructure failure into one `paused_weather` status; the reason string is the only discriminant, so an agent choosing `install_tile` vs `advance_one_day` must parse free text.
- The `WORK_ORDER_PAUSED` notice names `advance_one_day` but not `manage_work_windows`, even though `assessWorkWindow` advertises `install_tile` for a trafficability block.

## How to fix

- Re-evaluate `soilTrafficabilityReason(field.soil)` (plus flood and drainage reopen) inside `runScheduler` before dispatch, using `field.trafficable` only as a cache.
- Add a canonical `pauseReasonCode` field and set `enablingTool` from `workWindowGate` (`:183-201`).
