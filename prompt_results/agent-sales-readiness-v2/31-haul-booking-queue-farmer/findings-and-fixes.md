# Findings and fixes — haul booking queue farmer

All findings are **source-verified**; no runtime probe was completed in this audit.

## F-01 — `sell_spot` standing hit is driven by caller-supplied dates — High

`tools/registry/markets-tool-sell-spot.ts:707-720` reads `deliveryDay` and `deliveryYearIndex` from tool arguments, computes `deliveryWindowMissed`, and at `:729-750` lowers `counterpartyStanding[deliveryDest]` using `deliveryWindowStandingDelta`. No persisted booking is consulted. Since standing feeds `counterpartySalePriceCents` (`engine/market-system.ts:1059-1060`) and `settledLotPriceCents` (`market-sale-paths.ts:230-244`), a caller can lower the price of its own sale with a fabricated past date.
**Fix:** remove the sale-time standing branch and rely on `applyDeliveryWindowMisses` (`market-system.ts:743`, night at `:325`); if needed, look up the due day from `state.scheduled` for that lot/destination.

## F-02 — Destination ranking can be bypassed by a caller `dest` — Medium

`haul_load` sets `rankingBypassed` when `dest !== 'best'` and honours the caller value (`logistics.ts:947-959`); `settle_elevator` prefers caller `dest` over `lot.buyerId` (`:1422-1429`). The top-ranked buyer therefore does not always receive the grain.
**Fix:** accept only `dest:'best'` or a valid id from `rankHaulDestinations`; reject unknown ids and surface the ranking winner alongside any explicit choice.

## F-03 — No committed seed-1 reference for the booking→haul→ticket chain — Medium

`docs/reference/scripted-year-baseline.json` has `pulse_grain_sale` (`:47`) and `grade_moisture_settlement` (`:126`) but no haul scenario.
**Fix:** add a seed-1 mechanic scenario asserting a freight debit at `haul_load`, a queue idle cost, and a positive `settlementCents` at `settle_elevator`.

## F-04 — Cap is enforced at booking, not at haul — Low

`ELEVATOR_DAILY_BU_CAP = 5000` (`logistics.ts:103`) is a fallback; real limits come from `receivingCapacityBu` (`:128-137`) checked in `schedule_delivery` (`:1232`) and `scheduleHaulBooking` (`:644`). `haul_load` only requires a prior booking (`:960-978`).
**Fix:** re-check capacity at haul time against the booking's destination/day, or document the transitive guarantee.

## F-05 — `selectElevatorBuyer` has no live caller — Low

`engine/elevator.ts:667-681` is published but unused; the live ranking goes through `rankHaulDestinations` → `elevatorBuyerAlternatives`.
**Fix:** remove from the public barrel or wire it into `rankHaulDestinations` in place of the raw `[0]` selection.

## Confirmed working (no fix required)

- `get_elevator_matrix` exposes slot depth, queue, freight proxy and per-buyer remaining capacity (`logistics.ts:754-888`).
- `rankHaulDestinations` has four live callers (`:798,950,1444`; `markets-tool-sell-spot.ts:247`) and sorts on net revenue (`elevator.ts:658-663`).
- `elevatorQueueThroughput`/`elevatorQueueCost` are live and can defer settlement (`logistics.ts:1495-1507`; `markets-tool-sell-spot.ts:594-608`).
- `schedule_delivery` and `haul_load` mutate state and post freight (`:1266-1285`, `:1116-1142`).
- `applyDeliveryWindowMisses` runs at Night and charges a real `8c/bu` penalty and standing loss (`market-system.ts:325,743-805`).
- Standing is observable via `get_market_standing` (`market-channels.ts:311-330`) and priced into later sales.

## Fix order

1. F-01 — remove caller-controlled standing changes.
2. F-02/F-03 — bind ranking to the realised buyer and add reference evidence.
3. F-04/F-05 — tighten the cap check and clean up unused API surface.
