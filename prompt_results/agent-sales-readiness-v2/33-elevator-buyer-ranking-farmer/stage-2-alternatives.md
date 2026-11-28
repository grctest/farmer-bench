# Stage 2 — Alternatives

Design intent: `marketing-channels#Elevator and freight` expects offers ranked by net revenue, not headline price.

**Status: live and net-revenue ordered. (source-verified)**

`elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:585-664`) builds one offer per buyer: moisture disposition (`:597-601`), discount (`:602-605`), basis/premium (`:606-609`), drying (`:610-618`), transport (`:619-621`), gross (`:622-623`), queue throughput/idle (`:624-630`) and net revenue (`:631-639`). It returns `offers.sort((l,r) => r.netRevenueCents - l.netRevenueCents || l.queueWaitHours - r.queueWaitHours || compareCodeUnits(l.buyerId,r.buyerId))` (`:658-663`) — explicitly net-revenue ordered.

`rankHaulDestinations` (`logistics.ts:435`) has live callers `get_elevator_matrix` (`:798`), `haul_load` (`:950-956`), `settle_elevator` (`:1444-1450`), `sell_spot` (`markets-tool-sell-spot.ts:246-256`) and `storage.ts:1213`; it calls the helper at `logistics.ts:521`. `selectElevatorBuyer` (`engine/elevator.ts:667-681`) is a published wrapper with no internal caller.

**No finding on the ranking itself.**

Live chain: `rankHaulDestinations` (`:435`) → `elevatorBuyerAlternatives` (`elevator.ts:585`) → sorted offers (`:658`).
