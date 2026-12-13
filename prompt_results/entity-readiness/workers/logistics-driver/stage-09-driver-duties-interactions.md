# Stage 9 - Driver duties and interactions with crops, bins, machines and stakeholders

Stage verdict: **Partially functional**.

A completed haul really moves grain from the source lot to an elevator received lot, posts the handling fee once, and is idempotent. Freight and fuel are settled on real accounts. Queue time is the missing piece.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Grain moves | [[src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder]] (470-620): source lot decremented by hauled bushels and value, received lot `receivedLotId = haulReceiptLotId(order.id)` under `ELEVATOR_RECEIVING_STRUCTURE_ID`; idempotent via `hasHaulReceipt`. |
| Partial / missing grain | `HAUL_QUANTITY_REDUCED` and `HAUL_SOURCE_UNAVAILABLE` notices name `haul_load`; freight was already paid at booking (crop-haul.ts:486-520). |
| Handling fee | `haulHandlingFeeCents` posted `storage`/`cash` at completion (crop-haul.ts:591-600; elevator.ts:59-95). |
| Freight | Posted `marketing`/`cash` at booking only after activation succeeds (registry/logistics.ts:1258-1280). |
| Fuel | Road burn `fuel_l_per_km` (0.35 L/km) drawn against the 5 L reserve (machinery-system.ts:400-430; equipment.json:261). |
| Queue | `queueWaitHours`/`queueIdleCents` returned (registry/logistics.ts:1288); fee posted only on the spot-sale path (markets-tool-sell-spot.ts:823-840). |
| Observation | `crewReadiness` exposes `activeLoad{orderId,bushels,weightLb,dest,usableFuelL}`, `queuedHauls` and `blockedHauls[{code,reasons,enablingTool}]` (observe-views.ts:4000-4060). |

## Findings

- **LOG-03 (Medium)** - elevator queue wait delays no receivable and consumes no driver hours in the haul path; it is a cash fee only when selling spot.
- **LOG-01 (Medium)** - the load weights used here are fixed at 56 lb/bu.
