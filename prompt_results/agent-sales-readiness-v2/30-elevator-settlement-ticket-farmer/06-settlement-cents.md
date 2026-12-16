# Stage 6 — Settlement cents

Question: does `elevatorSettlementCents` match the ticket total posted to cash or receivables?

## What works

- **source-verified** The ticket overload of `elevatorSettlementCents` delegates to
  `buildSettlementTicket(quantityBuOrInput).netCents` (`elevator.ts:296-305`), so for ticket inputs it
  agrees exactly with the live formula.
- **source-verified** The live settle tool does not call `elevatorSettlementCents`; it calls
  `buildSettlementTicket` directly (`logistics.ts:1985`) and reconciles the net against posted cash.

## What is broken

- **source-verified** The numeric overload is a different formula:
  `max(0, quantityBu * price - discount - drying)` (`elevator.ts:306-313`). It omits moisture shrink,
  handling, freight, bin-mixing, inspection dockage and queue cost, so a caller using the numeric
  form can get a materially higher number than the ticket pays.
- **source-verified** No internal caller uses it; it is only re-exported publicly
  (`public/engine.ts:477`, `public/engine-markets.ts:38`) and disclosed as legacy in
  `src/farmbench/validity/authority-map.ts:39-44`. An agent reading the docs could still take it as
  the settlement authority.

Fix: remove/deprecate the numeric overload (or route it through a minimal ticket with explicit zero lines) and point docs at `buildSettlementTicket`.
