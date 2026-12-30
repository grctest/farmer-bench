# 04 — Scheduling: does `runScheduler` honour trafficability?

**Stage question:** does the scheduler refuse or pause blocked work, not just warn?

**Evidence classes:** `runtime-probed` (`probe-mud-trafficability.seed1.out` →
`scheduler`, `consequence`), `source-verified`
(`src/farmbench/engine/scheduler/index.ts`,
`src/farmbench/engine/scheduler/carry-over.ts`),
`doc-verified` (`lat.md/scheduler.md`, `lat.md/crops.md#Soil`).

## The mechanics as written

`runScheduler` (`scheduler/index.ts:662`) and its
helpers apply the trafficability gate in four places:

1. **Active orders** — any order whose field is missing or
   `!field.trafficable && !trafficOverrideFor(order)` is paused with
   `pauseWorkOrder(order, 'weather', 'field not trafficable', ...)` and a `WORK_ORDER_PAUSED`
   effect (`index.ts:982-1010`).
2. **Queued orders** — the dispatch loop `continue`s past a queued order on an untrafficable
   field (`index.ts:1258-1266`).
3. **Paused-order resume** — `resumeWeatherPausedOrders` requires the field to be trafficable
   before resuming (`index.ts:1810-1850`).
4. **Repaired-machine recovery** — the same field check before a paused breakdown order
   resumes (`index.ts:1900-1930`).

`trafficOverrideFor(order)` reads `order.trafficOverride` or
`order.effectData.trafficOverride` (`index.ts:595-600`),
so an explicit override is the only way past the gate.

`workWindowGateForDispatch` layers lightning/smoke and passes `trafficable` into the work
window gate (`index.ts:605-617`).

## Measured behaviour (seed 1, field F-001, `row_crop_tractor_150` + `chisel_plow_12ft`)

| Scenario | Order after 2 phases | `lastProgressHours` | Machine condition / hours / fuel |
|---|---|---|---|
| Warm, trafficable | active → `paused_operator` (seeded breakdown at 5.5 h) | 5.497 | 54.725 / 5805.5 / 164.57 L |
| Frozen mid-order (cached flag false) | `paused_weather`, reason `field not trafficable` | **0** | **55 / 5800 / 250 L (unchanged)** |
| Frozen flag set false but soil left trafficable | active (agronomy rewrote the flag true) | 5.497 | 54.725 / 5805.5 / 164.57 L |
| Saturated mid-order | paused weather | 0 | unchanged |

`consequence` adds the resume path:

- freeze mid-order → `paused_weather` ("field not trafficable"), no progress;
- thaw → the next phase resumes the order (`status: active`, `lastProgressHours: 4.717`);
- a pause aged past `AUTO_CANCEL_PAUSED_DAYS = 21`
  (`carry-over.ts:110`) →
  `activate_work_order` returns `WEATHER_WINDOW_CLOSED` with
  `{action:'cancel', reason:'paused 21 days, past the 21-day cap'}` and the order becomes
  `cancelled`.

So the scheduler does not just warn: it stops dispatch, pauses the order and eventually
cancels it.

## What works

- The gate is a hard stop. A blocked order accrues no hours, no wear and no fuel.
- Paused orders are paused with a weather `pausedReason` and `enablingTool` metadata, and
  they auto-resume from the scheduler when the field dries/thaws.
- The 21-day auto-cancel prevents an order from sitting on a wet field all season.

## What is broken or missing

1. **The gate reads the cached `field.trafficable` boolean, not `isTrafficable(field.soil)`**
   (F-08). The agronomy pass rewrites the flag every quarter-day tick, so the practical lag is
   at most one tick; the mismatch shows up only if the scheduler runs before the agronomy pass
   in a tick, or when a tool mutates soil without a tick. `lat.md/crops.md#Soil` says the
   boolean is live; it is live at tick granularity, not call granularity.
2. **The scheduler does not surface why an order was skipped.** A queued order on an
   untrafficable field just `continue`s; only an already-active order produces the
   `WORK_ORDER_PAUSED` effect and reason.
3. **`trafficOverride` bypasses the gate entirely** (by design), but the scheduler does not
   emit a cost notice at dispatch time. The extra wear is only visible after the pass.
4. **No scheduler-side check of the work-window seam** for `spray` (see
   [03-work-windows.md](03-work-windows.md#the-spray-verdict-ignores-its-trafficable-argument));
   `workWindowGateForDispatch` passes `sprayTrafficable: trafficable`, so the scheduler path is
   actually stricter than the read tool for spray.

## Fixes

- Replace `!field.trafficable` in the scheduler's dispatch/pause checks with a single helper
  `fieldWorkable(state, field, order)` that ORs
  `field.trafficable === true || isTrafficable(field.soil) === true` (except frozen soil,
  which must always block unless overridden), so the scheduler and the order tools agree.
- Emit a `WORK_ORDER_BLOCKED_TRAFFICABILITY` notice (with field, reason and `enablingTool`)
  for queued orders skipped a full day.
- On a 21-day auto-cancel, return the field's current `soilTrafficabilityReason` in the
  cancellation payload so the agent knows it was weather, not a bug.

**Evidence class:** `runtime-probed` + `source-verified`.
