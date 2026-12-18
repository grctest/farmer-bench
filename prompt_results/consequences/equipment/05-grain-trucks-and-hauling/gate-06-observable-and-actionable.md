# Gate 6 - Observable and actionable

Run identity: seed 1, standard (`realism_v1`), full observability, baseline,
standard difficulty, pragmatist, 365 days. Opening scenario `standard`. No runtime probe.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `get_elevator_matrix`, `get_machinery_status`, `get_inventory`, `get_work_orders`, `get_observation`, `get_market_standing`, `get_action_capacity`, `get_spill_status` |
| Registration/availability predicate | read-only `*` tools |
| Handler | `.../logistics.ts#getElevatorMatrix`; `.../machinery.ts` machinery status; `.../observe.ts#observeToolEntries`; `.../operations.ts#get_spill_status` |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | notices written by machinery/market/scheduler Night passes |
| Persisted state | notices, blocked-haul rows, queue/capacity readouts |
| Observation/alert | payload/GVW/axle refusals returned inline with measured limits; `DUE_SERVICE` names `schedule_maintenance`; `FUEL_RESERVE_LOW` names `refuel`; `WET_HOLDING_LIMIT`; `SILO_HEATING` names `manage_storage`; `DELIVERY_WINDOW_MISSED` with days late and posted penalty; `CAPACITY_SHORTFALL` names `hire_contractor`; `WORK_ORDER_PAUSED` reasons; worker `activeLoad` (bushels, lb, dest, usable fuel) and `blockedHauls` (`AXLE_FROST_LIMIT`/`GVW_BREACH`/`PAYLOAD_EXCEEDED`/`REGULATORY_BLOCK` mapped from the paused reason, enabling `activate_work_order`) |
| Recovery action | every refusal names an enabling tool; `activate_work_order`, `repair_machine`, `refuel`, `schedule_maintenance`, `manage_storage`, `hire_contractor`, `buy_machine` |
| Buyer/disposal gate | standing and blacklist shown by `get_market_standing` before a sale |
| Ledger/NAV settlement | read-only |
| Exact source symbol | `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations`; `src/farmbench/engine/observe-views.ts` (activeLoad/blockedHauls); `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Evidence class | source-verified |

## Disclosures that work

- Refusals carry cause, ids and limits: `PAYLOAD_EXCEEDED` includes `bushels`,
  `capacityBu`, `payloadTons`; `SPRING_FROST_AXLE_LIMIT` includes month,
  `axleLimitLb`, `perAxleLb`; `SLOT_REQUIRED` includes `dest`, `booked`, requested
  bushels and the `schedule_delivery` reason.
- `blockedHauls` maps pause reasons to the four load/regulatory codes and points at
  `activate_work_order`.
- Delivery misses are itemized with the booking id, days late and cash penalty.

## Disclosure defects

- `TRAILER_CARRYOVER_BLOCKED` names `enablingTool: clean_trailer_bed`, which is not
  registered in any tool group - a text-only agent following it gets
  `UNKNOWN_TOOL` (F-05-04).
- `MACHINE_SPILL`/`MACHINE_SPILL_UNREPORTED` notices and `machineSpillObservation`
  can never be produced because no path records a machine spill (F-05-05).
- `get_elevator_matrix` reports remaining capacity without the NPC bookings that
  `schedule_delivery` counts, so the matrix can show room the booking then refuses
  (F-05-09).
- The active-load weight shown to the worker is `bushels * 56`, the same unit
  basis as the gate, so a wheat load's displayed weight is wrong in the same
  direction as the gate (F-05-01).

## Verdict

**Partially functional.** Observations are timely and actionable for haul,
service, fuel, wet holding, delivery misses and capacity, but one enabling tool is
phantom and two advertised alert families are unreachable.
