# Stage 3 — Destination ranking

Design intent: `marketing-channels#Elevator and freight` expects offers ranked by net revenue and the top buyer to receive grain.

**Status: live and used to choose the load's buyer; bypassable. (source-verified)**

`rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:435`) builds `ElevatorBuyerTerms` from catalog channels, engine basis/premium overrides (`:322-383`), distance, competitor occupancy (`:282`, `:472`) and current bookings, then calls `elevatorBuyerAlternatives` (`:521`), which sorts by `netRevenueCents` desc, then wait, then `buyerId` (`engine/elevator.ts:658-663`).

Live callers: `get_elevator_matrix` (`:798`), `haul_load` (`:950-959`), `settle_elevator` (`:1444-1450`), `sell_spot` (`markets-tool-sell-spot.ts:246-256`) and `storage.ts:1213`. `haul_load` uses `ranked[0].buyerId` unless the caller names a destination (`:947-959`), so ranking genuinely changes where grain goes.

**Finding (high, source-verified; shared with prompt 33 F-01):** a caller `dest` sets `rankingBypassed:true` and is honoured (`logistics.ts:947-959`); `settle_elevator` also prefers caller `dest` over `lot.buyerId` (`:1422-1429`), and cash is priced from that dest (`:1452-1457`). The top-ranked buyer need not receive grain. Fix: accept only `dest:'best'` or a valid id from `rankHaulDestinations`, reject unknown ids, and echo both the winner's and chosen buyer's `netRevenueCents`.

`selectElevatorBuyer` (`engine/elevator.ts:667-681`) is a published wrapper with no internal caller (only public re-exports) — advisory API surface.

Live chain: `rankHaulDestinations` (`:435`) → `elevatorBuyerAlternatives` (`elevator.ts:585`) → `haul_load` (`:950`) / `settle_elevator` (`:1444`) / `sell_spot` (`:247`).
