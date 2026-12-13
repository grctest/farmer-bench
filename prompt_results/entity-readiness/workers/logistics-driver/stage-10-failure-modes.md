# Stage 10 - Failure modes: no-show, injury, quit, failed review, gate rejection

Stage verdict: **Fully functional** technically.

Each failure is specific and non-destructive: no inventory is lost and no cash is minted by a rejected haul.

## Trace

| Failure | Outcome (source-verified) |
|---|---|
| No-show | `noShowProbFor` (task-assignments.ts:433-446) drives `rollTaskAttendance`; a haul operator no-show pauses the order `operator_no_show` with reassignment guidance (scheduler/index.ts:905-931). |
| Chore no-show | `planChore` pay 0, morale -3, no cover (task-assignments.ts:1026-1040). |
| Injury | Unavailable until recovered; wages still payable; comp claim posted once (labor-system.ts:712-731, 948-1006). |
| Quit | `employed: false` at morale <= 15, accrued pay payable; the load stays on the order and is reassignable. |
| Failed review | Critical unreviewed work fails closed at Night; pay withhold reconciled (delegation.ts:423-520; labor.ts:334-430). |
| CDL failure | `REGULATORY_BLOCK` with reasons (registry-work-order-activation.ts:555-575); unreachable in practice (LOG-02). |
| Overload / frost / GVW | `PAYLOAD_EXCEEDED`, `AXLE_FROST_LIMIT`, `GVW_BREACH`; order not activated and freight not charged (registry/logistics.ts:1206-1258). |
| Empty fuel reserve | `fuelBurnAgainstReserve` reports `dry`; the order pauses rather than burning below 5 L (machinery-system.ts:420-430). |
| Queue timeout | `DELIVERY_DEFERRED` on the spot path when the offered bushels exceed receiving capacity (markets-tool-sell-spot.ts:728-742); the haul path only reports `deferredBu`. |

## Findings

- **LOG-03 (Medium)** covers the queue path: a deferred haul has no driver-time cost and no posted idle fee.
- No harness crash, inventory loss or cash mint was found in any rejection path.
