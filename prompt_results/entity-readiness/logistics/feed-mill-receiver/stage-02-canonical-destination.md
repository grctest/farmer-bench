# Stage 2 - Canonical destination

`canonicalDeliveryDest` must bind each ranked buyer to one receiving key so bookings cannot be split across aliases.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| One key per buyer | Pass | source-verified | `src/farmbench/tools/registry/logistics.ts#CANONICAL_DELIVERY_DEST:238-246`, built from `receiving.json` |
| Bookings store the canonical key | Pass | source-verified | `schedule_delivery` uses `dest = canonicalDeliveryDest(requestedDest)` (`:1314-1316`) and writes `productId: dest` (`:1394`); `scheduleHaulBooking` uses `bookingDest` (`:668`, `727-737`) |
| Capacity is counted on the same key | Pass | source-verified | `bookedDeliveryBu` canonicalizes again (`:540-556`); `remainingReceivingBu` canonicalizes (`:154-169`); the booking gate uses the canonical value (`:688-689`, `:1356`) |
| No legacy alias collapse | Pass | source-verified | Unknown buyers keep their own id (comment and `?? dest` at `:238-245`) |
| The ranked buyer stays on the lot | Pass | source-verified | Booking keeps `rankedBuyerId: dest` (`:734`); settlement reads `lot.buyerId` (`:1546-1552`) |

## Full trace

- **Public tool:** `schedule_delivery`, `haul_load`, `settle_elevator`.
- **Handler:** booking (`:1306-1408`), haul (`:1000-1190`), settlement (`:1414-1700+`).
- **Mutation:** scheduled `delivery` item (`:1388-1397`); consumed once by `haul_load` (`:1155-1177`).
- **Night caller:** haul work-order settlement.
- **Observation:** `dest`/`destination` fields in each result.
- **Ledger effect:** freight at haul; proceeds at settlement.
- **Source symbols:** `canonicalDeliveryDest`, `bookedDeliveryBu`.
- **Evidence class:** source-verified.

## Analysis

Identity is consistent: the physical key drives capacity and the ranked buyer id is preserved for premium and standing. `feed_mill` maps to itself, so a manually named feed-mill booking cannot be split from its capacity by an alias.

## Stage findings

None.
