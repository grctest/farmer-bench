# Work-order carry-over

## Scope

Paused/overdue work orders across the year boundary: hold windows, auto-cancel thresholds, resume re-validation, overdue bump caps, and field-history carry-over.

Docs: `lat.md/scheduler.md#Work scheduling#Carry-over and resume`, `lat.md/crops.md#Crops and soil#Planting timing and weather losses`, `lat.md/land-water.md#Land, leases, and water#Crop history and rotation`.

Source: `src/farmbench/engine/scheduler/carry-over.ts` (`MACHINE_HOLD_DAYS`, `AUTO_CANCEL_PAUSED_DAYS`, `OVERDUE_BUMP_CAP`, `OVERDUE_AUTO_CANCEL_DAYS`, `pausedDays`, `isStale`, `overdueDays`, `overdueCancelDue`, `resumeWindowOpen`, `autoResumeDecision`), `src/farmbench/engine/scheduler/work-orders.ts#absoluteDueDay`, `src/farmbench/engine/scheduler/index.ts` night carry-over pass, `src/farmbench/engine/field-history.ts#unharvestedCarryoverFitnessFactor`, `src/farmbench/engine/field-history.ts#plowObligationFromHistory`.

## What persisted / what reset

| Behaviour | Result | Evidence |
|---|---|---|
| Pause age across year boundary | Persisted via `pausedYearIndex` + `pausedDay`; `pausedDays(order, 5, 1)` for a pause at `0/360` returns 10 | `runtime-probed` |
| Machine hold (`MACHINE_HOLD_DAYS = 5`) | `isStale` becomes true after 5 paused days and releases the machine binding while leaving the order paused | `source-verified`, `runtime-probed` |
| Paused auto-cancel (`AUTO_CANCEL_PAUSED_DAYS = 21`) | `autoResumeDecision` at `1/5` (14 paused days) returns `resume`; at `1/30` (35 days) returns `cancel` with `WEATHER_WINDOW_CLOSED`; night pass also compares `>= 21` | `runtime-probed` |
| Overdue auto-cancel (`OVERDUE_AUTO_CANCEL_DAYS = 21`) | `overdueDays(order, 30, 1)` for due `0/360` returns 35 and `overdueCancelDue` true | `runtime-probed` |
| Overdue bump cap | `OVERDUE_BUMP_CAP = 7`; nightly +1 priority until the cap, then held | `source-verified` |
| Resume conditions | Closed key set (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`, `lightning_clear`); re-validated against fresh `ObservedConditions`; operator pauses never auto-resume | `source-verified` |
| Window open check | `resumeWindowOpen` compares absolute run days, so a window does not reopen after the year boundary | `source-verified` |
| Unharvested markers | `withUnharvestedCarryoverMarker` -> persisted history; `unharvestedCarryoverFitnessFactor` reads prior `yearIndex < currentYearIndex`; no reset | `source-verified` |
| Plow obligation | `plowObligationFromHistory` reads prior harvested root-crop year and holds a paused follower planting | `source-verified` |

## Findings for this area

- **Low — unanchored due-year defaults to year 0.** `absoluteDueDay(order)` uses `order.dueYearIndex ?? 0`. A dated order created in year >= 1 without a `dueYearIndex` is treated as due in year 0 until the Night pass anchors it, so `isOverdue`/`overdueDays` can display a huge overdue count during the day. Most current work-order creation paths leave `dueDay` null, and the Night pass anchors before the overdue branch, so the impact is transient. Fix is F7 in [findings-and-fixes.md](findings-and-fixes.md).
- **No reset found** for the explicit carry-over contract (`pausedYearIndex` is stamped by `pauseWorkOrder` and preserved across nights).

## Runtime status

- `bun test tests/unit/engine/paused-order-carryover.test.ts` — pass.
- `bun /tmp/multiyear_probe2.ts` — output recorded in [verification.md](verification.md).
