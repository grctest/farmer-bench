# 65 Stage 1 — Orientation

Trace: `get_input_market`, `get_observation`, machinery/fuel reads before buying.

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `get_input_market` phase `*` markets (read-only in effect); `get_machinery_status`/refuel reads are machinery-group tools (catalog, phase-gated) | `tools/registry/markets.ts:1677`; `tools/registry/machinery.ts` (`refuelToolEntry` re-exported :109) |
| Registration | Single entries; registry duplicate-throws | `tools/registry.ts#TOOL_REGISTRY` |
| Handler | Quote per product via `inputMarketQuote`; extras = in-transit cents, scheduled count, seed shortages, refuge terms. Yard diesel on-hand is **not** a `get_input_market` field — it is `inventory[diesel]` sum (`yardDieselLitres`) surfaced inside `refuel` results and machinery status paths | `tools/registry/market-input-quote.ts#inputMarketQuote:54`; `tools/registry/machinery-logistics.ts#yardDieselLitres:1086` |
| Mutation | None (reads) | — |
| Night caller | N/A; shock state consumed is Night-written (05) | `engine/supply-shocks.ts` |
| State | `scheduled[input_delivery|fuel_delivery]`, `inventory`, `market.pricesCents`, `supplyShocks.records`, machine `fuelTankL` | as above |
| Observation | Quote: `unitPriceCents, commodityMovePct, bulkDiscounts[], discountCents(max-cap tier), capUnits, onHand, inTransit, eta*, available, rationingPct, substitutes, strikeExposure, priceShockEvents, shockIds`; observation `pendingInputs[]` (inputs only — **fuel deliveries are not in pendingInputs**, observe-views filters `kind==='input_delivery'`); refuel result: `yardOnHandL, yardCapacityL, fuelReserveL, usableL` | `market-input-quote.ts:111-143`; `observe-views.ts:2896-2908`; `machinery-logistics.ts:921-924,1308-1309` |
| Ledger/NAV | `inputOrdersInTransitCents` = prepaid tied up (inputs); fuel prepaid has no equivalent observation total found | `input-market.ts#inputOrdersInTransitCents:1121` |
| Evidence class | source-verified | — |
| Gate verdict | **Partial** | below |

## Gates

- **Exposed/Reachable: Pass** — phase `*` reads; machinery reads phase-gated but discoverable.
- **Executed/Effective: Partial** — quotes are honest catalog×shock×macro(commodity)
  for the **default** supplier; no standing fill factor, no energy move, no
  shock-strike expectation, and no combined fuel-tank position (onHand+incoming
  vs 2,000 L) in one read. Agent must assemble yard position from inventory +
  scheduled + refuel-result fields.
- **Observable/recoverable: Partial** — ETAs, rationing, substitutes, shock ids
  visible; `pendingInputs` omits `fuel_delivery` (asymmetry vs inputs).
- **Settled/durable: Pass** (reads).
- **Repeatable: Pass** source-verified.

Finding → **65-L1** (pendingInputs fuel omission / no single tank-position read),
plus IB-04 in `02-macro-pricing.md`.
