# Gate 6 — Observable and actionable

**Gate verdict: PASS for load/booking/queue/pest/wear alerts; PARTIAL for spill and trailer-bed; the missing `clean_trailer_bed` tool is an actionability failure.**

## Observation inventory (source-verified)

| Consequence | Observation | Fields | Source |
|---|---|---|---|
| Overload | `PAYLOAD_EXCEEDED` / `GVW_BREACH` / `SPRING_FROST_AXLE_LIMIT` | machine, bushels, capacity, limits, month | [[src/farmbench/engine/crop-haul.ts#haulLoadGate]] |
| No booking | `SLOT_REQUIRED` | dest, bushels, booked | `haul_load` |
| Double booking | `TRUCK_ALREADY_BOUND` | truck, bound order, enabling tool | [[src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal]] |
| Elevator queue | queued bu, wait hours, idle cost in haul result | yes | `haul_load` |
| Pest contamination | Pest gate code + enabling tool at completion | lot, tool | [[src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder]] |
| Trailer carryover | `TRAILER_CARRYOVER_BLOCKED` names `clean_trailer_bed` | prior product, last cleanout | same — but the tool does not exist |
| Partial delivery | `HAUL_QUANTITY_REDUCED` | delivered vs requested | same |
| Empty source | `HAUL_SOURCE_UNAVAILABLE` | lot, freight already paid | same |
| Truck wear/service | `get_machinery_status`, `SERVICE_DUE` | yes | machinery-system |
| Haul spill | **no record, no alert** | none | helpers uncalled |

## Gaps

- The only disclosed recovery for a trailer carryover is a tool that is not registered (P5-02).
- A haul spill is invisible to waste/inspection liability (P5-01).
- The load gate's limits are in `short tons` and 56 lb/bu bushels; its payload readout does not disclose the assumed bushel weight (P5-04).

## Evidence

Source-verified. Whether agents notice: **not re-probed**.
