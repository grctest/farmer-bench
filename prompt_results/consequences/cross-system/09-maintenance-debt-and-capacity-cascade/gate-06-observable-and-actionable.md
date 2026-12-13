# Gate 6 — Observable and actionable

`buildObservation`, machinery status, work-order and debt alerts disclose cause, ids, deadline and enabling repair before loss. Evidence class: **source-verified**; tool registration checked.

| Condition | Earliest observation | Discloses | Enabling tool | Registered |
|---|---|---|---|---|
| Low fuel reserve | `FUEL_RESERVE_LOW` alert / `lowFuelReserveObservation` | tank, reserve, usable litres | `refuel` | yes |
| Dry tank pause | order pause reason `machine refuel — tank dry` | machine | `refuel` | yes |
| Overdue service | `SERVICE_DUE` notice (`NOTICE-SERVICE-DUE-...`) | machine id, 100 h/500 km, cost phrase | `schedule_maintenance` | yes |
| Grounded | `MACHINE_GROUNDED` notice | order id, 40-point threshold | `repair_machine`/`schedule_maintenance` | yes |
| Breakdown pause | order status `paused_operator` with reason, shop ready alert | machine, ready tick | `repair_machine`, `manage_shop` | yes |
| Cold exposure | cold-exposure comparator notice | condition loss, laid-up comparison | `lay_up_machine` | yes |
| Repair quote | `repair_machine` data `repairQuote`, `repairNetNavCents` | parts, labour, days, vendor | n/a (the action itself) | yes |
| Maintenance due | `get_maintenance_due`/shop alert | hours, km, overdue | `schedule_maintenance`, `manage_shop` | yes |
| Deferred upkeep | `UPKEEP_DEBT_ACCRUAL` notice + `get_upkeep` debt points | posting cents, points | `complete_upkeep_item` | yes |
| Replacement cover | shop alert with `replacementCover` quote | fee, window, reason | `book_custom_hire_replacement` | yes |

The enabling-tool references are validated at the observation boundary by `validateRegisteredToolReference` / `noticeEnablingTool`.

## Caveat

A breakdown stamps `readyTick` but not `repairTimeDays` (`machinery-system.ts:500-517`), while the replacement-cover quote reads `machine.repairTimeDays` and defaults to one day when absent (`shop.ts:499-536`). The disclosed cover window therefore understates the actual 2-5 day breakdown downtime (F09-03).

## Verdict

Gate 6 passes on disclosure.
