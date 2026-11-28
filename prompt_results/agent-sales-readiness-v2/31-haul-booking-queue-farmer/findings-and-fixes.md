# Findings and fixes — haul booking queue farmer (current-source re-run)

Severity: high for caller-controlled standing/price or buyer-selection effects, medium for missing committed evidence, low for transitive guarantees and unused API. All findings **source-verified** unless labeled. Every claimed gap was re-opened against current `src/`; no previously claimed gap was found fixed in this pack.

## Open findings

### F-01 — `sell_spot` standing hit is driven by caller-supplied dates — High
`tools/registry/markets-tool-sell-spot.ts:707-720` reads `deliveryDay` and `deliveryYearIndex` from tool arguments, computes `deliveryWindowMissed`, and at `:729-750` lowers `counterpartyStanding[deliveryDest]` using `deliveryWindowStandingDelta`. No persisted booking is consulted. Standing feeds `counterpartySalePriceCents` (`engine/market-system.ts:1059-1060`) and `settledLotPriceCents` (`engine/market-sale-paths.ts:230-244`), so a caller can reprice its own sale with a fabricated past date.
**Fix:** remove the sale-time standing branch and rely on `applyDeliveryWindowMisses` (`market-system.ts:743`, night `:325`); if needed, resolve the due day from `state.scheduled` for that lot/destination. (Shared with prompt 32 F-04.)

### F-02 — Destination ranking can be bypassed by a caller `dest` — High
`haul_load` sets `rankingBypassed` when `dest !== 'best'` and honours the caller value (`logistics.ts:947-959`); `settle_elevator` prefers caller `dest` over `lot.buyerId` (`:1422-1429`) and prices cash from it (`:1452-1457`). The top-ranked buyer need not receive grain or matching cash.
**Fix:** accept only `dest:'best'` or a valid id from `rankHaulDestinations`, reject unknown ids and surface both the winner's and the chosen buyer's `netRevenueCents`. (Shared with prompt 33 F-01.)

### F-03 — No committed seed-1 reference for the booking→haul→ticket chain — Medium
`docs/reference/scripted-year-baseline.json` has 12 mechanic scenarios (`pulse_grain_sale`, `grade_moisture_settlement`, …) but no haul scenario; the per-lens counterfactual `31-haul-booking-queue-farmer` asserts only a cash delta. **committed-artifact.**
**Fix:** add a seed-1 mechanic scenario asserting a freight debit at `haul_load`, a queue idle cost and a positive `settlementCents` at `settle_elevator`.

### F-04 — Cap is enforced at booking, not at haul — Low
`ELEVATOR_DAILY_BU_CAP = 5000` (`logistics.ts:103`) is a fallback; real limits come from `receivingCapacityBu` (`:128-137`) checked in `schedule_delivery` (`:1234`) and `scheduleHaulBooking` (`:644`). `haul_load` only requires a prior booking (`:960-978`).
**Fix:** re-check capacity at haul time against the booking's destination/day, or document the transitive guarantee.

### F-05 — `selectElevatorBuyer` has no live caller — Low
`engine/elevator.ts:667-681` is published but unused internally (only public re-exports `public/engine.ts:815`, `public/engine-markets.ts:40`); live ranking goes through `rankHaulDestinations` → `elevatorBuyerAlternatives`.
**Fix:** remove from the public barrel or wire it into `rankHaulDestinations` in place of the raw `[0]` selection.

## Confirmed working (no fix required) — all source-verified

- `get_elevator_matrix` exposes slot depth, queue, freight proxy and per-buyer remaining capacity (`logistics.ts:757`).
- `rankHaulDestinations` has live callers (`:798,950,1444`; `markets-tool-sell-spot.ts:247`; `storage.ts:1213`) and sorts on net revenue (`elevator.ts:658-663`).
- `elevatorQueueThroughput`/`elevatorQueueCost` are live and can defer settlement (`logistics.ts:991`; `markets-tool-sell-spot.ts:589`; `logistics.ts:1495-1507`).
- `schedule_delivery` and `haul_load` mutate state and post freight (`:1266-1285`, `:1116-1142`).
- `applyDeliveryWindowMisses` runs at Night and charges a real `8c/bu` penalty and standing loss (`market-system.ts:325,743-805`).
- Standing is observable via `get_market_standing` (`market-channels.ts:311`) and priced into later sales.

## Fix order

1. F-01 and F-02 — remove caller-controlled standing/buyer levers.
2. F-03 — bind ranking evidence in a committed seed-1 case.
3. F-04 / F-05 — tighten the cap check and clean up unused API surface.
