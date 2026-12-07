# Gate 4 — Propagating

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal]]`, `[[src/farmbench/engine/scheduler/capacity.ts#TRUCK_DOUBLE_BOOKING_CODE]]` (per `lat.md/machinery-labor.md`); `pauseWorkOrder` |
| Spread path | one truck down → shared slot lost → combine/bin/elevator starve |
| Evidence class | source-verified by design doc + symbol search / not read in full |

Assessment: the double-booking refusal is the key anti-dup guard for shared truck
slots. A truck breakdown pauses the haul order through the shared machinery
path. I did not trace the full starvation chain from a lost truck slot to a
stopped combine in this pass.
