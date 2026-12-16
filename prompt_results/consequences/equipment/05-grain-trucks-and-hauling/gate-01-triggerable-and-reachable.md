# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `haul_load`, `schedule_delivery`, `settle_elevator`, `sell_spot` (with `scheduleHaul`), `refuel`, `repair_machine`, `calibrate_equipment`, `activate_work_order`, `buy_machine` |
| Registration/availability predicate | machinery/logistics/markets domains; `machineCapabilityVerdict` for `haul` (truck capability, service, delivery, fuel, double-booking) |
| Handler | `tools/registry/logistics.ts#logisticsToolEntries`; `crop-haul.ts#applyHaulWorkOrder` |
| Engine mutation | `crop-haul.ts#haulLoadGate`; inventory transfer and `L-<order.id>-ELEV` receipt; `machinery-system.ts#roadHaulBurnL` |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem`; `market-system.ts` delivery windows |
| Persisted state | truck condition/hours/odometer/fuel, source lot split, received lot, elevator tickets, delivery bookings, road distance |
| Observation/alert | `get_elevator_matrix` capacities, `get_machinery_status`, delivery-window misses |
| Recovery action | split load, thaw wait, repair/refuel, second truck, custom haul |
| Buyer/disposal gate | elevator quality gate, buyer standing |
| Ledger/NAV settlement | handling fee, freight, sale ticket |
| Exact source symbol | `crop-haul.ts#haulLoadGate`; `#applyHaulWorkOrder` |
| Evidence class | source-verified |

**Verdict: PASS.** Both trucks reach the same paths; only one is opening.
