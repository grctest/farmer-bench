# Stage 7 — Realized buyer

**Status: caller `dest` can override the ranking winner.**

`haul_load` resolves its destination as `rankingBypassed ? requestedDest : (ranked[0]?.buyerId ?? 'elevator')` (`tools/registry/logistics.ts:947-959`). `settle_elevator` resolves `dest` from an explicit caller `dest`, then the lot's `buyerId`, then the storage structure (`:1422-1429`), and prices from that dest via `destinationRealizedPriceCents` (`:1452-1457`). The cash price uses the chosen buyer's engine premium/basis; `rankedNetRevenueCents` is reported separately (`:1927`) rather than enforced.

Consequently the top-ranked offer does not always receive the grain, and the cash can differ from the quoted net revenue of the winner. `get_elevator_matrix` already warns with `rankingBypassed` when the caller's `dest` differs from `ranked[0]` (`:805-809`), but `haul_load` and `settle_elevator` do not fail or require confirmation.

**Finding (high, source-verified):** an agent (or a mis-set tool argument) can route grain to a lower-net buyer, so "top-ranked buyer receives grain and cash matches quoted net revenue" is not guaranteed. Fix: accept only `dest:'best'` or an id present in `rankHaulDestinations`; reject unknown ids; when a caller overrides the winner, emit `rankingBypassed:true` plus the winner's `netRevenueCents` and the chosen buyer's `netRevenueCents` so the agent can see the foregone value.

Live-caller chain: `rankHaulDestinations` (`:950,1444`) → caller `dest` override (`:957-959,1422-1429`) → `destinationRealizedPriceCents` (`elevator.ts:1148`) → `sellSpotLot` (`logistics.ts:1764`). Source-verified, not runtime-probed.
