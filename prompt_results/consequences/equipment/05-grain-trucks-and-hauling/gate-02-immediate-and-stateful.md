# Gate 2 — Immediate and stateful

**Gate verdict: PASS for order/lot/receipt/freight state; FAIL for spill and trailer-bed records.**

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `haul_load`, `schedule_delivery`, `settle_elevator`, `refuel`, `calibrate_equipment`, `repair_machine`, `manage_shop`, `sell_machine` |
| Registration / availability | [[src/farmbench/tools/registry/logistics.ts#logisticsToolEntries]], [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] |
| Handler | `haul_load` handler; [[src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder]] |
| Engine mutation | lot split/transfer, elevator ticket increment, handling-fee ledger, trailer-bed stamp, delivery-booking consumption |
| Scheduler/Night caller | [[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]] haul/transport path; [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] |
| Persisted state | Source lot quantity/value; received lot `L-<order.id>-ELEV` with `storageStructureId`, quality/identity; `elevator.tickets`; `scheduled` delivery rows; `extendedSystems.trailerBeds`; truck condition/fuel/odometer/service/calibration |
| Observation / alert | `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT`, `SLOT_REQUIRED`, `TRUCK_ALREADY_BOUND`, `TRAILER_CARRYOVER_BLOCKED`, `HAUL_QUANTITY_REDUCED`, `HAUL_SOURCE_UNAVAILABLE`, pest-gate code |
| Recovery action | split load, clean trailer bed (missing), repair/refuel, second truck, `schedule_delivery`, custom haul |
| Buyer / disposal gate | `settle_elevator` / market sale paths; [[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]] |
| Ledger / NAV | Freight `marketing`/cash at booking; handling fee `storage`/cash at receipt; lot enters inventory NAV |
| Evidence class | source-verified |

## First persisted mutation

`haul_load` creates and (usually) activates a haul work order and posts freight. On completion, `applyHaulWorkOrder` moves the bushels into the received elevator lot and posts the 3c/bu handling fee, once per deterministic receipt id.

## Failures

- No state records a haul spill or a registered trailer bed.
