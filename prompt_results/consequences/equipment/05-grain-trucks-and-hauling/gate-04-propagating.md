# Gate 4 — Propagating

**Gate verdict: PASS for truck/order/lot/elevator/capacity propagation; spill propagation cannot occur.**

## Propagation paths (source-verified)

| From | To | Mechanism | Source |
|---|---|---|---|
| Truck breakdown | Haul order | `broken` set → order paused; truck slot held | [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] |
| Truck unavailable | Second haul order | `TRUCK_ALREADY_BOUND` / truck slot count | [[src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal]] |
| Spring axle limit | Booking/dispatch | `haulLoadGate` and `haulComplianceVerdict` | [[src/farmbench/engine/crop-haul.ts#haulLoadGate]], scheduler |
| Delivery booking | Haul | Booking consumed only after work-order creation succeeds | `haul_load` |
| Source lot | Elevator lot | quantity/value split with all quality/identity fields carried | [[src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder]] |
| Pest-contaminated lot | Buyer | `storagePestBuyerGate` blocks with enabling tool | same |
| Wet holding | Stored lot | wet-holding clock advances while haul is pending | storage/drying |
| Truck slot | Combine/bin | A down truck starves harvest/unload | scheduler capacity |
| Haul spill | Waste liability | **not propagated**: helpers uncalled | [[src/farmbench/engine/crop-haul.ts#recordHaulSpill]] |
| Trailer carryover | Next product | **not propagated**: no registered bed | [[src/farmbench/engine/crop-haul.ts#trailerCarryoverBlocked]] |

## Evidence

Source-verified. No runtime probe.
