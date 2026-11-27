# Findings and fixes — elevator buyer ranking farmer

All findings are **source-verified**; no runtime probe was completed in this audit.

## F-01 — Caller `dest` bypasses the net-revenue winner — High

`tools/registry/logistics.ts:947-959` (`haul_load`) and `:1422-1429` (`settle_elevator`) let a caller name any destination, overriding `ranked[0]`. Cash is priced from that chosen dest (`:1452-1457`), so the top-ranked buyer need not receive grain or cash matching its quote.
**Fix:** restrict `dest` to `'best'` or an id from `rankHaulDestinations`; reject unknown ids; when overriding, echo both the winner's and the chosen buyer's `netRevenueCents`.

## F-02 — `rankHaulDestinations` is not an agent-facing tool — Medium

`rankHaulDestinations` (`logistics.ts:435`) has no `OrderedToolDefinition`; the exposed read is `get_elevator_matrix` (`:754`).
**Fix:** register a read-only `rankHaulDestinations` alias or rename the catalog entry so the public surface matches the helper docs.

## F-03 — No reference case links ranked buyer to realised cash — Medium

`docs/reference/scripted-year-baseline.json:126-143` records a settlement but no ranking assertion.
**Fix:** add a seed-1 scenario with two differentiated buyers, `dest:'best'`, and assert `buyerId === rankedBuyerId` and `settlementCents === ticket.netCents`.

## F-04 — Caller basis/premium are silently ignored in `settle_elevator` — Low

`logistics.ts:1466-1468,1951-1956`. Cash is safe; agent feedback is weak.
**Fix:** hard-reject those keys with `INVALID_SALE`/`CALLER_PRICING_IGNORED` when a lot is supplied.

## Confirmed working (no fix required)

- `elevatorBuyerAlternatives` (`engine/elevator.ts:585-664`) ranks on net revenue, then wait, then buyer id (`:658-663`), and has four live callers (`logistics.ts:798,950,1444`; `markets-tool-sell-spot.ts:247`).
- Competitor occupancy flows from `createCompetitorSystem` (`competitor-arena.ts:218`) through `competitorQueueBuForDay` (`logistics.ts:282`) into `queuedBu` (`:485-518`) and settlement queue cost (`:548-574,1801-1821`).
- Engine basis/premium derive from standing and catalog (`logistics.ts:322-383`); caller basis never reaches the payable price (`:1466-1469,1951-1956`).
- `destinationRealizedPriceCents` (`elevator.ts:1148-1178`) is the single realised-price helper and is live at `logistics.ts:812,1452`.
- `settlementCashReconciliation` (`elevator.ts:1095-1104`) fails closed at `logistics.ts:1847-1863`.

## Fix order

1. F-01 — bind realised buyer to the ranking winner.
2. F-02/F-03 — make the ranking callable and provable.
3. F-04 — consistent caller-price rejection.
