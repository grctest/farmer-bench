# Gate 6 — Observable and actionable

**Status: Partially met (source-verified).** Load-gate, queue, fuel, service, calibration, breakdown, fire and
delivery-miss observations all name a registered enabling tool. The machine-spill state and the trailer-carryover
refusal are not observable/actionable in the public surface.

## Observations and alerts

| Condition | Surface | Code | Enabling tool | Notes |
|---|---|---|---|---|
| Payload / axle / capability refusal | tool result | `PAYLOAD_EXCEEDED`, `SPRING_FROST_AXLE_LIMIT`, `NO_CAPABLE_EQUIPMENT` | `haul_load` caller fixes bushels/destination | `HaulLoadGateVerdict.data` carries measured limits |
| No delivery booking | tool result | `SLOT_REQUIRED` | `schedule_delivery` | `booked` and `bushels` reported |
| Booking full / out of hours | tool result | `SLOT_FULL`, `OUT_OF_HOURS` | `schedule_delivery` | `nextAvailableDay` |
| Gate activation refusal | tool result | `REGULATORY_BLOCK` etc. | `manage_workforce` / `train_worker` / `activate_work_order` | `activationArgs` echoed |
| Double-booked truck | tool result | `TRUCK_ALREADY_BOUND` | `get_action_capacity` | `boundOrderId` reported |
| Fuel low / dry | notice + observation `fuelReserveLOW`, `usableFuelL`, `lowReserve` | `FUEL_RESERVE_LOW` | `refuel` | `lowFuelReserveObservation` is live in `observe.ts` and `get_machinery_status` |
| Fuel empty refusal | `machineCapabilityVerdict` | `FUEL_EMPTY` | `refuel` | |
| Cold start | `machineCapabilityVerdict` | `COLD_START_REFUSED` | `refuel` (winter diesel) | |
| Service due / overdue | `SERVICE_DUE` notice, `DUE_SERVICE` refusal, `get_machinery_status.calibration` | `DUE_SERVICE` | `schedule_maintenance` | |
| Calibration overdue | `get_machinery_status` (`calibration` rows + due day) | — | `calibrate_equipment` | `calibrationKindsForMachine` |
| Breakdown | `paused_operator` alert + `MACHINE_GROUNDED` notice | | `repair_machine`, `activate_work_order` | `observe-alerts.ts` names both |
| Fire | notice `MACHINE_FIRE` | `MACHINE_FIRE` | `repair_machine` | cleanup deferred → `borrow_operating_line` |
| Machine spill | Night notice `MACHINE_SPILL` + `MACHINE_SPILL_UNREPORTED` | | `get_machinery_status` | **not** visible in `get_machinery_status` or `get_observation` (F-06) |
| Trailer carryover | notice `TRAILER_CARRYOVER_BLOCKED` | | `clean_trailer_bed` | **unregistered tool** (F-02) |
| Wet holding limit | Night notice + `storage:...` alerts | | `manage_storage` | |
| Delivery window missed | notice `DELIVERY_WINDOW_MISSED` | | `MARKET_REALIZED_LOSS_ENABLING_TOOL` | includes penalty amount |
| Elevator refusal | tool result `ELEVATOR_REJECTED` / `NOT_AT_ELEVATOR` / `DELIVERY_DEFERRED` | | `manage_storage` / `haul_load` | |
| Mycotoxin sample grade | settlement result `sample` grade + dockage | | `manage_storage` (`dry_batch`) | |

## Earliest observation

- Before booking: `get_action_capacity` (truck slots), `get_machinery_status` (condition, fuel, calibration, service
  clocks), `get_elevator_matrix` (daily receiving capacity, ranked buyers).
- At booking: the `haul_load` result (freight, queue, ranked destinations, truck loads, distance).
- At dispatch/activation: the `activate_work_order` / scheduler refusal code with `enablingTool`.
- At delivery: the `settle_elevator` ticket lines (shrink, drying, grade, dockage) and the notice list.

## Gaps

- Machine `spill` is written at Night and settled at Night, but `machineSpillObservation`
  (`src/farmbench/engine/machinery.ts`) has no live caller and `get_machinery_status` /
  `src/farmbench/engine/observe-views.ts` publish no spill field. The agent can learn of a spill only from the
  Night notice, and cannot read its state afterwards.
- The trailer-carryover notice names `clean_trailer_bed`, which is not a registered tool, so the action is a
  phantom for a text-only agent (violates the enabling-tool contract in `lat.md/tools.md`).

Evidence class: **source-verified**.
