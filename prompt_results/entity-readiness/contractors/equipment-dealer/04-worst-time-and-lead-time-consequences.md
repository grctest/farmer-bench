# Stage 4 — Worst time to engage and lead-time consequences

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

New machines carry a real lead-time queue: `buy_machine` refuses an order whose
arrival falls past day 365 of the current run year
(`LEAD_TIME_EXCEEDS_HORIZON`), stamps `availableYearIndex/Day` from the current
clock plus `leadTimeDays`, and `machineDelivered` gates work-order binding until
that day. There is no backdating path: the availability fields are computed from
`state.clock` and a caller-supplied `availableDay` or lead-time argument is
never read. Used listings always use `leadTimeDays = 0` and arrive with
condition 58 / 2,000 engine-hours.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Horizon guard | `buy_machine` with a long-lead item late in the year | Phase `M/A/E`; tier/cash gates before this | `arrivalOrdinal = dayOrdinal(clock) + leadTimeDays`; if `> dayOrdinal(yearIndex, 365)` → `LEAD_TIME_EXCEEDS_HORIZON` before any post | No mutation (returns input state) | Code plus `availableDay` and `enablingTool: 'buy_machine'` | No charge | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Lead-time queue is real | `buy_machine` returns `leadTimeDays`, `delivered`, `queuePosition`; `get_machinery_status` returns per-machine `leadTimeDays`, `orderedYearIndex/Day`, `availableYearIndex/Day`, `delivered` | Same tools | `availableOrdinal` from `dayOrdinal(clock) + leadTimeDays`; machine persisted with `availableYearIndex/Day` when lead > 0 | `MachineState.availableYearIndex/availableDay`; `deliveryQueuePosition` counts undelivered fleet | Night `applyDeliveryNotices` emits `MACHINE_DELIVERED` on the arrival tick; `MACHINE_DELIVERED` alert enabling tool is `get_machinery_status` | Cash/loan posts at order time; asset enters the fleet immediately but is not bindable | `src/farmbench/engine/machinery.ts#machineAvailableOrdinal`, `#machineDelivered`, `#equipmentLeadTimeDays`; `src/farmbench/engine/machinery-system.ts#applyDeliveryNotices` | source-verified |
| No backdating / no caller date | `buy_machine` generated schema; no `availableDay` handler key | Dispatcher validation only admits registered/fallback keys | Handler never reads `availableYearIndex`, `availableDay` or `leadTimeDays` from args | Availability is always derived from `state.clock` and catalog | n/a | n/a | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Used immediacy and condition | `buy_machine` with `used: true`; `used_price_cents` null for some items → `USED_UNAVAILABLE` | Same | `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)`; machine gets `condition: USED_MACHINE_CONDITION` (58), `engineHours: USED_MACHINE_ENGINE_HOURS` (2000), no availability stamp | `condition 58`, `engineHours 2000`, `lastServiceEngineHours 2000`, recomputed realistic resale | `used: true`, `delivered: true`, `leadTimeDays: 0` | Used price charged; resale mark set at purchase | `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`, `#USED_MACHINE_ENGINE_HOURS`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Delivery gates bind | `create_work_order`/`activate_work_order` bind a machine | Scheduler capacity and activation checks | `machineDelivered(machine, yearIndex, day)` filters serviceable fleet in `capacityResourcesForState` and blocks binding in work-order activation | A delivered machine is bindable; an undelivered one is not | `get_machinery_status` shows `delivered` false until arrival | n/a | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; `src/farmbench/tools/registry-work-order-activation.ts` | source-verified |
| Arrival notice | Night machinery pass | `clock.phase === 'night'` | `applyDeliveryNotices` loops machines whose `machineAvailableOrdinal === today` | Adds once-keyed `NOTICE-MACHINE-DELIVERED-<id>` | Notice states lead days and "may be bound to work" | n/a | `src/farmbench/engine/machinery-system.ts#applyDeliveryNotices`; `src/farmbench/engine/observe-alerts.ts` | source-verified |

## Trace

1. A late-season order passes the tier, cash and option gates, then computes
   `arrivalOrdinal = dayOrdinal(clock) + leadTimeDays`.
2. If arrival is in the next run year, the handler returns
   `LEAD_TIME_EXCEEDS_HORIZON` with no state change.
3. Otherwise it stamps `availableYearIndex/Day`, adds the machine (undelivered),
   posts the price and (if financed) issues the term loan. The machine cannot
   be bound until `machineDelivered` returns true.
4. On the arrival day's Night tick, `applyDeliveryNotices` emits the
   `MACHINE_DELIVERED` notice; the next `get_machinery_status` shows
   `delivered: true`.
5. A used purchase sets `leadTimeDays = 0`, condition 58 and 2,000 engine-hours,
   so no availability stamp is written and it is delivered immediately.

## Defects touching this stage

- **EQD-07 (Low, documentation):** the live lead-time distribution is per
  catalog row (0–42 days); the prompt summary "7/14/21/28/35/42 by tier" is only
  approximately true (T1 includes 0-day and 14-day rows; T2/T3 mix 21/28/35).
- **EQD-08 (Low, economic):** the used purchase price (52.5% of new) is far
  above the immediate appraisal carry value (about 21.75% of new for a 58%/
  2,000-hour unit), producing a roughly 59% day-one NAV loss.

## Evidence class

`source-verified`. The existing ED-10 test (lead-time discoverability and
undelivered starts) is a `committed-artifact`; it was not executed.

