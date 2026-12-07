# Stage 2 - Work enabled and compatibility (parallelisation)

## Stage question

Does `checkMachineConfigure` bind the second truck only to haul/unload work, does a haul order check payload, GVW, the Feb-Apr axle limit and the CDL exemption, can two trucks be bound to two distinct loads at the same tick, and do both move bushels through the storage/settlement path?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `haul_load` registered once. |
| Reachable | Pass | source-verified | Second truck delivered after acquisition. |
| Executed | Pass | source-verified | `haulLoadGate` + activation checks per order. |
| Effective | Pass | source-verified | Two distinct `machineId`s can hold two orders; `truckDoubleBookingRefusal` only blocks the same truck. |
| Observable & recoverable | Pass | source-verified | Specific refusal codes. |
| Settled & durable | Pass | source-verified | Per-order receipt id. |
| Repeatable & economical | **Unproven** | source-verified wiring | Crew/queue/dryer can cap the gain. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Payload/GVW/axle gate | `src/farmbench/engine/crop-haul.ts:384-452` | source-verified | Wired |
| CDL exemption | `src/farmbench/engine/task-assignments.ts:214`; `registry-work-order-activation.ts:558` | source-verified | Wired |
| One truck cannot be double-booked | `src/farmbench/engine/scheduler/capacity.ts:240-279` (`truckDoubleBookingRefusal`) | source-verified | Wired |
| Truck slots = serviceable trucks | `scheduler/capacity.ts:360-381`; `scheduler/index.ts:518` (`boundTruckSlots`) | source-verified | Wired |
| Crew = 1 + employed | `scheduler/capacity.ts:370-372` | source-verified | Bottleneck |

## Full trace

- Public tool: `haul_load`.
- Handler: `haulLoadGate` then order creation binds a specific `machineId`.
- Engine mutation: `applyHaulWorkOrder` per order; two orders settle independently.
- Scheduler/Night: `boundTruckSlots` counts active haul orders against `trucks`; crew hours gate how many run in a phase.
- Observation: ticket per order.
- Ledger/NAV: freight/handling per order.

## Source-verified specifics

- The double-booking refusal is keyed to a single truck, so two trucks are not blocked from two loads.
- The scheduler's `trucks` count rises with the second serviceable truck, so the slot gate admits a second haul.

## Gaps

- **S2-F01 (Medium)**: crew hours, the shared elevator queue and the dryer are not increased by a second truck; a single-owner operation may not run both at once.
- **S2-F03 (Medium)**: 56 lb/bu payload default.
