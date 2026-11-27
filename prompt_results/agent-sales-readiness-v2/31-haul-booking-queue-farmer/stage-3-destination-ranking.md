# Stage 3 — Destination ranking

**Status: live and used to choose the load's buyer; not exposed under the helper's own name.**

`rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:435-527`) builds `ElevatorBuyerTerms` from catalog channels, engine basis/premium overrides (`engineBuyerTermsOverrides` at `:322-344`, `deriveBuyerTerms` at `:354-383`), distance (`:205-220`), competitor occupancy (`:485-518`) and current bookings (`:512-518`), then calls `elevatorBuyerAlternatives` (`:521`). That helper sorts by `netRevenueCents` descending, then `queueWaitHours`, then `buyerId` (`engine/elevator.ts:658-663`).

Live callers: `get_elevator_matrix` (`logistics.ts:798`), `haul_load` (`:950-959`), `settle_elevator` (`:1444-1450`) and `sell_spot` (`markets-tool-sell-spot.ts:246-256`). `haul_load` uses `ranked[0].buyerId` unless the caller explicitly names a destination (`:957-959`), so ranking genuinely changes where grain goes and which premium/basis is realised.

**Finding (medium, source-verified):** `rankHaulDestinations` is a helper, not a registered tool. The agent-facing read is `get_elevator_matrix`; a caller of `haul_load` can set `dest` to any string and set `rankingBypassed:true` (`:947-959`), bypassing the net-revenue winner. `settle_elevator` likewise prefers a caller `dest` over the lot's ranked buyer (`:1422-1429`). Fix: require `dest:'best'` or a ranked buyer id in both tools; reject unknown destinations and echo `rankingBypassed` as a warning with the top-ranked alternative.

`selectElevatorBuyer` (`engine/elevator.ts:667-681`) is a published wrapper with no internal caller; treat it as advisory API surface.

Live-caller chain: `rankHaulDestinations` (`:435`) → `elevatorBuyerAlternatives` (`elevator.ts:585`) → `haul_load` (`:950`) / `settle_elevator` (`:1444`) / `sell_spot` (`:247`). Source-verified, not runtime-probed.
