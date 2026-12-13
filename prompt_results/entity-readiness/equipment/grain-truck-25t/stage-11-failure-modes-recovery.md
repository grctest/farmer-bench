# Stage 11 - Failure modes and recovery

**Verdict: Fully functional** (source-verified; codes are specific and non-destructive).

## Enumerated failure modes

| Mode | Rejection code | Recovery tool named | Evidence |
|---|---|---|---|
| Payload over 25 short tons | `PAYLOAD_EXCEEDED` | `reduce_bushels` | `src/farmbench/engine/crop-haul.ts#haulLoadGate`; `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict` |
| GVW over 80,000 lb | `GVW_BREACH` | `reduce_bushels` | same |
| Spring axle frost (Feb-Apr) | `SPRING_FROST_AXLE_LIMIT` / `AXLE_FROST_LIMIT` | `reschedule` | same; `src/farmbench/tools/registry-work-order-activation.ts` |
| Past 150-mile CDL exemption without a CDL | `REGULATORY_BLOCK` | `manage_workforce` / `train_worker` | `src/farmbench/engine/task-assignments.ts#cdlGateForHaul`; activation gate |
| Empty tank | order paused (`dry`), `FUEL_RESERVE_LOW` alert | `refuel` | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `#lowFuelReserveObservation` |
| Breakdown | machine `outOfService`, order paused | `repair_machine`, `schedule_maintenance` | `src/farmbench/engine/machinery-system.ts` breakdown branch |
| Missing parts | `partsStatus: ordered` | `repair_machine` (dealer queue) | same |
| Muddy/frozen approach | weather wear multiplier, frozen pause | reschedule / override with priced uplift | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` |
| Cold start | `coldStartRiskPct` | `refuel` winter grade or `lay_up_machine` | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` |
| Lien-blocked sale | lien code | `release_lien` | `src/farmbench/engine/lender.ts#lienSaleGuard` |
| Elevator queue | `DELIVERY_DEFERRED` | reschedule / smaller load | `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`) |

## Notes

- Rejected activation returns before the freight post: `haul_load` returns the activation code with the booking unconsumed, so a rejected haul cannot move grain, mint cash or consume the slot.
- A haul whose source lot is empty posts `HAUL_SOURCE_UNAVAILABLE` and no received lot; freight is not refunded (it was charged at booking), which is disclosed in the notice.
- No failure path was exercised at runtime; codes and rollback order are source-verified.
