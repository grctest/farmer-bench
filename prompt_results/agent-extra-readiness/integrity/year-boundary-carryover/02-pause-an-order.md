# 02 — Pause an order

Stage goal: start a paused-order TTL before day 365 and confirm where the pause stamp lives.

## Public path (runtime-probed, seed 1)

`probe-year-boundary.seed1.ts` (clock fixture at year 0, day 360, morning):

1. `configure_machine { machineId: 'row_crop_tractor_150', attachmentId: 'chisel_plow_12ft' }` → `OK`.
2. `start_work_order { field_id: 'F-001', operation: 'till', acres: 1 }` → `OK`, `WO-001`.
3. `activate_work_order { work_order_id: 'WO-001', machine_id: 'row_crop_tractor_150', operator_id: 'W-owner' }` → `OK` (`active`).
4. `pause_work_order { work_order_id: 'WO-001', reason: 'weather' }` → `OK`.

Resulting order:

| Field | Observed value |
|---|---|
| `status` | `paused_operator` |
| `pausedDay` | `360` |
| `pausedYearIndex` | `0` |
| `machineId` | `row_crop_tractor_150` (retained) |
| `operatorId` | `W-owner` (retained) |
| `pausedReason` | `weather` |

## Source chain

- `src/farmbench/tools/registry/scheduler.ts:462` (`pause_work_order`) calls `pauseWorkOrder(order, 'operator', reason, state.clock.day, state.clock.yearIndex)`.
- `src/farmbench/engine/scheduler/work-orders.ts:847` stamps `pausedDay: day` and `pausedYearIndex: yearIndex` together.
- `src/farmbench/engine/scheduler/carry-over.ts:386` (`pausedDays`) subtracts `absoluteRunDay(pausedYearIndex, pausedDay)` from `absoluteRunDay(currentYearIndex, currentDay)`, so the TTL is continuous across day 365 when both year indices are present.

## What works

- The public pause path records both `pausedDay` and `pausedYearIndex`, so the TTL is keyed to absolute run days and does not reset at the crop-year rollover (see `05` and `06`).
- The machine binding is retained on pause (the agent loses the operator at day close only; Night calls `nightlyOperatorRelease`).

## What is broken for an agent

- `pause_work_order` passes the literal `'operator'` pause kind to `pauseWorkOrder` regardless of `reason`. The `pausedKindForReason` helper (`carry-over.ts:326`) that maps weather/zone terms to `weather`/`zone_blocked` has no caller, so the row above is `paused_operator` even though the reason says `weather`.
  - An operator pause is **never** auto-resumed (`autoResumeDecision` returns `hold` `WORK_ORDER_PAUSED`), so an agent cannot ask for an auto-resumable weather pause through the public tool surface. Weather/zone-blocked pauses only arise from the engine's weather/trafficability systems.
  - Fix in `findings-and-fixes.md#F3`.

