# Stage 5-6 - Settlement path and default-run probe

Does cash post only at the delivered ticket, and in the default run does `sell_spot` silently settle direct?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Enforced, not delivered, no scheduleHaul | markets-tool-sell-spot.ts:343-356 -> `DELIVERY_REQUIRED` | source-verified | No cash |
| Enforced, not delivered, scheduleHaul | 357-383 -> `DELIVERY_SCHEDULED` via `scheduleHaulBooking` | source-verified | No cash |
| Enforced, delivered | 722-744 `sellSpotLot` posts cash directly | source-verified | Cash |
| Enforced via settle | `settle_elevator` logistics.ts:1367-2004 posts cash at the ticket | source-verified | Cash |
| Default standard run gate | markets-tool-sell-spot.ts:284-289 with `hasDeliveryInfrastructure` false | source-verified | **enforceDelivery = false** |
| Default-run outcome | 722-744 executes | source-verified | **Settles direct** |

## Trace (source-derived, not runtime-probed)

For a plain `--seed 1`-style standard run with no elevator state and no `marketSalePaths`, the branch at 284-289 sets `enforceDelivery` false. The `DELIVERY_REQUIRED` branch (338) is then never evaluated, and the sale posts cash through `sellSpotLot` without any booking or haul. This is exactly the "silently settle direct" seam the prompt describes - but its cause is the duplicate `hasDeliveryInfrastructure` gate, not a default-off flag.

## What is broken/missing

- The default run does not exercise delivery enforcement (D32-1, High).
- The `DELIVERY_REQUIRED` rejection does not name an enabling tool (D32-3, Medium).
- When enforcement is on and the lot is already at the elevator, `sell_spot` still settles cash itself instead of routing through `settle_elevator` (D32-4, Low).
