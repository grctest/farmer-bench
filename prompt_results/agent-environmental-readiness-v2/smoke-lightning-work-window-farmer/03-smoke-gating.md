# 03 — Smoke gating

## Scope

Does a seeded smoke restriction actually block spray and outdoor work when the
index is high?

## Source verification (`source-verified`)

Entry points that refuse a smoke-closed window:

- `src/farmbench/tools/registry/field-work.ts` `spray_field` (order 15) calls
  `workWindowBlock(state, fieldId, 'spray')` before validation/booking.
- `src/farmbench/tools/registry/field-work.ts` `harvest_field` (order 17) calls
  `workWindowBlock(state, fieldId, 'harvest', trafficOverride)`.
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (used
  by `start_work_order` for till/weed/stone-pick/etc.) calls
  `workWindowGateForOrder(state, operation, trafficable)`.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` calls
  `workWindowBlock` so a paid contractor pass cannot enter a refused field.
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` holds paused
  orders with `SMOKE_RESTRICTED`; the scheduler auto-resume paths pass
  `workWindowGateForDispatch`.
- `src/farmbench/tools/work-window-gates.ts#workWindowBlock` returns
  `PRECONDITION_FAILED` with `code: WORK_WINDOW_CLOSED`, `reason: SMOKE_RESTRICTED`,
  `reasons: ["smoke:<n>"]`, `enablingTool` and `restartDelayHours`.

## Runtime probe (`runtime-probed`)

Seed `1`, pinned to smoke-closed day 3 (`smoke=58`, `lightning=false`):

- `manage_work_windows action=read` → all three verdicts `closed`,
  `code: SMOKE_RESTRICTED`, `reasons: ["smoke:58"]`, alert `workwindow:smoke`.
- `spray_field{field_id, product_id, rate_l_ac}` →
  `PRECONDITION_FAILED { code: WORK_WINDOW_CLOSED, reason: SMOKE_RESTRICTED,
  reasons: ["smoke:58"], enablingTool: manage_work_windows }`.
- `harvest_field{field_id}` → the same
  `PRECONDITION_FAILED / WORK_WINDOW_CLOSED / SMOKE_RESTRICTED`.
- `start_work_order{operation: till}` and `{operation: weed}` →
  `SMOKE_RESTRICTED` with `enablingTool: manage_work_windows`.
- `get_spray_stop_status` → `workWindow.spray: { status: closed,
  code: SMOKE_RESTRICTED }`.
- `get_observation` → `weather.workWindow` all `closed` and the
  `workwindow:smoke` alert.
- Day 2 (`smoke=1`, open) allowed the call to proceed to product validation
  (`NOT_FOUND` for a fake product rather than a window refusal).

### Probe: active wildfire smoke (read/write mismatch)

State with an active `wildfire_smoke` event and cached seam `smokeIndex: 1`:

- `get_observation` → `weather.smokeIndex: 1`, `weather.workWindow` all `open`.
- `spray_field` → `PRECONDITION_FAILED` with `WORK_WINDOW_CLOSED`,
  `reason: SMOKE_RESTRICTED`, `reasons: ["smoke:80"]`.

So a live smoke event blocks the write path while every read path reports open.

## What works

- A seeded smoke index ≥ 55 blocks new spray, harvest, outdoor `start_work_order`
  calls and contractor hires, with a machine-readable code and reason.
- `get_observation`, `manage_work_windows` and `get_spray_stop_status` publish the
  smoke-closed verdict and an alert with `enablingTool`.
- Paused-order resumption is held with `SMOKE_RESTRICTED`.

## What is broken or missing

1. **In-flight and queued work orders ignore the smoke gate (High).** A till
   order activated on open day 2 was pinned to smoke-closed day 3 and ticked with
   `end_phase`: it stayed `active` and progressed from `0%` to `72.7%` remaining
   distance (not paused, no notice). The scheduler's active-order tick loop and
   queued-dispatch loop never call `workWindowGateForDispatch`; only the resume
   paths do (see `src/farmbench/engine/scheduler/index.ts` around lines 860–1120
   and 1240–1330; `workWindowGateForDispatch` is only used at 1844 and 1946).
2. **Read paths are blind to a live `wildfire_smoke` event (High).** See the
   probe above; `assessWorkWindow` in `observe-views.ts`, `observability.ts` and
   `tools/registry/work-windows.ts` calls omit `activeEvents`.
3. **`plant_field` and `fertilise_field` bypass the outdoor gate (Medium).**
   On smoke-closed day 3, `plant_field` reached the frost gate
   (`FROST_RISK`), and with `frostOverride: true` reached seed validation — no
   `SMOKE_RESTRICTED`. `createFertilizerWorkOrder` and
   `createPlantingWorkOrder` never call `workWindowGateForOrder`.
4. **Spray trafficability read disagrees with the write gate (High).** See
   F3; on a non-trafficable field `get_spray_stop_status` says
   `open / OK` while `spray_field` refuses `TRAFFICABILITY`.

## How to fix it

- Enforce the window in the scheduler's tick loop: before progressing an
  `active` or dispatching a `queued` order, call
  `workWindowGateForDispatch(state, order, field, completedClock)` and pause
  with `pauseWorkOrder(order, 'weather', code, day, year)` when the code is not
  `OK` (add a notice with the gate's `enablingTool`). This reuses the same
  authority as the resume gate and closes the mid-order loophole.
- Add the `activeEvents`/`completedTick` options to every `assessWorkWindow`
  call that reads live state, or have `assessWorkWindow` default them from
  `state.events` and `state.clock.ticks`.
- Gate `plant_field` and `fertilise_field` with
  `workWindowGateForOrder(state, 'outdoor', field.trafficable || trafficOverride)`.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **new spray/harvest/outdoor bookings blocked correctly; in-flight
  work, event smoke reads and planting/fertilising still bypass the gate**

