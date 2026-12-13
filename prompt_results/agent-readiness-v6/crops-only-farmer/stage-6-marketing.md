# Stage 6 - Marketing

Question: do Evening `sell_spot`, `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, `get_elevator_slots`, `haul_load` and `schedule_delivery` share one price/gate authority with freight, shrink, moisture dockage, liens and collections, and post cash or receivables once?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Sell spot | `sell_spot` | `sellSpotToolEntries` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:180-840` |
| Lot selection | handler | delivery-preferred lot | `markets-tool-sell-spot.ts:403-417` |
| Guard lot | handler | first lot of crop | `markets-tool-sell-spot.ts:222-240` |
| Settlement lot | handler | `sellSpotLot(lot.id, ...)` | `markets-tool-sell-spot.ts:752-776` |
| Price | engine | `settledLotPriceCents` | `src/farmbench/engine/market-sale-paths.ts` |
| Elevator settle | `settle_elevator` | logistics registry | `src/farmbench/tools/registry/logistics.ts:1414` |
| Settlement ticket | engine | `buildSettlementTicket` | `src/farmbench/engine/elevator.ts` |
| Haul | `haul_load` | logistics | `logistics.ts:955` |
| Haul scheduling | `schedule_delivery` | logistics | `logistics.ts:1306` |
| `scheduleHaulBooking` | helper | not a registered tool; reached via `sell_spot scheduleHaul:true` | `logistics.ts#scheduleHaulBooking`; `markets-tool-sell-spot.ts:340-395` |
| Destination ranking | engine | `rankHaulDestinations` | `logistics.ts` |
| Contracts | `sign_marketing_contract` | engine-priced forward family | `src/farmbench/tools/registry/markets.ts:430-640`; `src/farmbench/engine/marketing-contracts.ts:409-700` |
| Limit orders | `place_limit_order` | markets registry | `markets.ts:366` |
| Elevator slots | `get_elevator_slots` | foundation registry | `foundation.ts:221` |
| Crop redirect | `sell_product` | `cropSaleRedirectFor` | `src/farmbench/tools/registry/market-sale-redirect.ts:1-70` |
| Collections | Night/Evening | `settleDueForwardContracts` | `src/farmbench/engine/marketing-contracts.ts:840-1000`; `market-system.ts:551` |
| Lien gate | sale | `lienSaleGuard` | `lender.ts:846-873`; `markets-tool-sell-spot.ts:222-240` |

## What works

- Spot sale prices from the engine quote and the graded lot, applies one buyer-standing multiplier, then drying/shrink/dockage and tool-layer friction, and settles the same lot id it priced (`sellSpotLot` at `:752-776`), so cash posts once against a real lot decrement.
- Caller price arguments are rejected (`CALLER_PRICING_IGNORED`), and the lien guard blocks pledged lots on the spot path.
- Contracts are engine-priced (forward premium, clamped floor/basis), and deferred/forward collections run from the persisted contract.
- `scheduleHaulBooking` is a helper reached through `sell_spot` with `scheduleHaul: true`, matching the prompt's note.

## What is broken or missing

- **The spot guard can check a different lot than the one settled.** When `lotId` is omitted, the guard checks the first same-crop lot (`:222-240`) while settlement picks a delivery-preferred lot (`:403-417`, `:752-776`). A pledged later lot can settle without a lien release. (Same defect as F-71-02.)
- **`cropSaleRedirectFor` derives the unit from `lots[0]`** when no lot id is given (`market-sale-redirect.ts:48-56`), so a mixed-unit inventory (bushel plus pounds) can be redirected to the bushel-only elevator path for a non-bushel lot.
- **Elevator/haul settlement internals were only inspected at registration**; freight/shrink/dockage at `buildSettlementTicket` were not traced to postings.
- **Moisture dockage and scale shrink are applied on the spot path** (verified) but their parity with `settle_elevator` is unconfirmed.

## Verdict for this stage

Partially functional: the spot path is state-priced and settles once, but the guard/settlement lot mismatch is a real lien bypass and the elevator path is untraced.

## Fixes

1. Resolve the settlement lot once and run every gate on that id (F-71-02).
2. In `cropSaleRedirectFor`, refuse or redirect per named lot when units are mixed.
3. Add settlement-ticket posting tests.

## Regression scenarios

- Positive: a spot sale of an unpledged lot posts cash exactly once and decrements that lot.
- Negative: selling a pledged lot is refused; a caller price is rejected; a mixed-unit crop does not route a pound lot to the bushel-only elevator.
