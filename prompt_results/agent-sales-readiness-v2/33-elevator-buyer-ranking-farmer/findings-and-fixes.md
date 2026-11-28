# Findings and fixes — elevator buyer ranking farmer (current-source re-run)

Severity: high for caller-controlled buyer selection, medium for tool exposure and missing committed evidence, low for feedback. All findings **source-verified** unless labeled. Every claimed gap was re-opened against current `src/`; none was found fixed.

## Open findings

### F-01 — Caller `dest` bypasses the net-revenue winner — High
`tools/registry/logistics.ts:947-959` (`haul_load`) and `:1422-1429` (`settle_elevator`) let a caller name any destination, overriding `ranked[0]`/`lot.buyerId`; cash is priced from that dest (`:1452-1457`). The top-ranked buyer need not receive grain or cash matching its quote. (Shared with prompt 31 F-02.)
**Fix:** restrict `dest` to `'best'` or a valid id from `rankHaulDestinations`; reject unknown ids; when overriding, echo both the winner's and the chosen buyer's `netRevenueCents`.

### F-02 — `rankHaulDestinations` is not an agent-facing tool — Medium
`rankHaulDestinations` (`logistics.ts:435`) has no `OrderedToolDefinition`; the exposed read is `get_elevator_matrix` (`:757`). An agent calling it by name gets an unknown-tool rejection.
**Fix:** register a read-only `rankHaulDestinations` alias delegating to the matrix ranking, or rename the catalog entry so the public surface matches the helper docs.

### F-03 — No reference case links ranked buyer to realised cash — Medium
`docs/reference/scripted-year-baseline.json` records settlements but no ranking assertion; the per-lens counterfactual asserts only a cash delta. **committed-artifact.**
**Fix:** add a seed-1 scenario with two differentiated buyers, `dest:'best'`, asserting `buyerId === rankedBuyerId` and `settlementCents === ticket.netCents`.

### F-04 — Caller basis/premium are silently ignored in `settle_elevator` — Low
`logistics.ts:1466-1468,1951-1956`. Cash is safe (payable price is `realized.realizedPriceCentsPerBu` at `:1469`), but agent feedback is weak. (Shared with prompt 30 F-03.)
**Fix:** hard-reject those keys with `INVALID_SALE`/`CALLER_PRICING_IGNORED` when a lot is supplied.

## Confirmed working (no fix required) — all source-verified

- `elevatorBuyerAlternatives` (`engine/elevator.ts:585-664`) ranks on net revenue, then wait, then buyer id (`:658-663`), with live callers `logistics.ts:798,950,1444`, `markets-tool-sell-spot.ts:247`, `storage.ts:1213`.
- Competitor occupancy flows from `createCompetitorSystem` (`competitor-arena.ts:218`) through `competitorQueueBuForDay` (`logistics.ts:282`) into `queuedBu` (`:485-518`) and settlement queue cost (`:548-574,1801-1821`).
- Engine basis/premium derive from standing and catalog (`:322-383`); the `overrides` parameter is not passed by any live caller (`:441-450`).
- `destinationRealizedPriceCents` (`elevator.ts:1148-1178`) is the single realised-price helper, live at `logistics.ts:812,1452`.
- `settlementCashReconciliation` (`elevator.ts:1095-1104`) fails closed at `logistics.ts:1847-1863`.

## Fix order

1. F-01 — bind realised buyer to the ranking winner.
2. F-02 / F-03 — make ranking callable and reference-proven.
3. F-04 — consistent caller-price rejection.
