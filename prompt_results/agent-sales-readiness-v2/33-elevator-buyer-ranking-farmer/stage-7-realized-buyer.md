# Stage 7 — Realized buyer

Design intent: the top-ranked buyer should receive the grain and cash should match its quoted net revenue.

**Status: caller `dest` can override the ranking winner. (source-verified)**

`haul_load` resolves its destination as `rankingBypassed ? requestedDest : (ranked[0]?.buyerId ?? 'elevator')` (`src/farmbench/tools/registry/logistics.ts:947-959`). `settle_elevator` resolves `dest` from an explicit caller `dest`, then the lot's `buyerId`, then storage structure (`:1422-1429`), and prices from that dest via `destinationRealizedPriceCents` (`:1452-1457`). `rankedNetRevenueCents` is reported separately (`:1927`) rather than enforced. `get_elevator_matrix` warns with `rankingBypassed` when the caller's `dest` differs from `ranked[0]` (`:805-809`), but `haul_load`/`settle_elevator` do not fail or require confirmation.

**Finding (high, source-verified; shared with prompt 31 F-02):** the top-ranked offer need not receive grain and cash can differ from the winner's net revenue. Fix: accept only `dest:'best'` or an id from `rankHaulDestinations`, reject unknown ids, and on override emit `rankingBypassed:true` plus both buyers' `netRevenueCents`.

Live chain: `rankHaulDestinations` (`:950,1444`) → caller override (`:957-959,1422-1429`) → `destinationRealizedPriceCents` (`elevator.ts:1148`) → `sellSpotLot` (`logistics.ts:1764`).
