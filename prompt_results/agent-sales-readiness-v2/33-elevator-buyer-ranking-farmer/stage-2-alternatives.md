# Stage 2 — Alternatives

**Status: live and ranks on net revenue.**

`elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:585-664`) builds one `ElevatorBuyerOffer` per buyer: moisture disposition (`:597-601`), moisture discount (`:602-605`), basis and premium (`:606-609`), drying fee (`:610-618`), transport cost (`:619-621`), gross revenue (`:622-623`), queue throughput and idle cost (`:624-630`), and net revenue (`:631-639`). It returns `offers.sort((l,r) => r.netRevenueCents - l.netRevenueCents || l.queueWaitHours - r.queueWaitHours || compareCodeUnits(l.buyerId,r.buyerId))` at `:658-663` — explicitly net-revenue ordered, not headline price.

`rankHaulDestinations` (`tools/registry/logistics.ts:435-527`) has four live callers: `get_elevator_matrix` (`:798`), `haul_load` (`:950-956`), `settle_elevator` (`:1444-1450`) and `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:246-256`). It calls the helper at `logistics.ts:521`. `selectElevatorBuyer` (`engine/elevator.ts:667-681`) is a thin published wrapper with no internal caller (advisory API surface).

**No finding on the ranking itself.** Live-caller chain: `rankHaulDestinations` (`:435`) → `elevatorBuyerAlternatives` (`elevator.ts:585`) → sorted offers (`:658`). Source-verified, not runtime-probed.
