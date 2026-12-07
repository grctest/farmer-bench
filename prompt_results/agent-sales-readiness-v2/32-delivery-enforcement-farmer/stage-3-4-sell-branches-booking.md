# Stage 3-4 - Sell branches and booking dependency

Do the `sell_spot` DELIVERY_REQUIRED and DEFERRED branches exist and route, and does the sale refuse to settle until a booking and haul exist?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Local enforcement gate | markets-tool-sell-spot.ts:284-289: `noHaulInfrastructure = !hasDeliveryInfrastructure(state) && input.enforceDelivery !== true`; then `effectiveDeliveryEnforcement` | source-verified | **Can force false** |
| `hasDeliveryInfrastructure` | markets-tool-sell-spot.ts:83-97: elevator, configId includes 'delivery', root/marketSalePaths markers | source-verified | **Omits `configId === 'standard'`** |
| DELIVERY_REQUIRED branch | markets-tool-sell-spot.ts:338-356 | source-verified | Exists |
| Schedule-haul branch | 357-383 (`scheduleHaulBooking`, returns `DELIVERY_SCHEDULED`, no cash) | source-verified | Exists |
| Deferred branch | 688-718 (`DELIVERY_DEFERRED` when throughput defers) | source-verified | Exists |
| Booking tool | `schedule_delivery` logistics.ts:1259-1363 | source-verified | Real |
| Haul tool | `haul_load` logistics.ts:936-1257 | source-verified | Real |

## Trace

- If `enforceDelivery` is true and the lot is not delivered, the sale either returns `DELIVERY_REQUIRED` or books a haul and returns without settling (338-383). Cash then comes from `settle_elevator` after the haul.
- If `enforceDelivery` is false, the handler proceeds straight to `sellSpotLot` (722-744) and posts cash.
- In a default standard run, `state.elevator` is undefined and `extendedSystems.marketSalePaths` is undefined (scenario.ts:796-811), so `hasDeliveryInfrastructure` is false. Hence `enforceDelivery` is false despite `deliveryEnforcementEnabled(state) === true`.

## What is broken/missing

The booking dependency is bypassed in the default run (D32-1, High).
