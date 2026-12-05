# 64 Stage 1 — Orientation

Trace: `get_input_market` + `get_observation` + inventory (`get_inventory`/observation) before planting.

## Evidence matrix

| Item | Evidence (source-verified unless noted) | File:symbol |
|---|---|---|
| Tool/schema | `get_input_market` phase `*`, domain `markets`, no hand schema (generated fallback); handler ignores args and reads catalog from context | `tools/registry/markets.ts:1677` `get_input_market` |
| Registration | One entry order 74 in `marketsToolEntries`; `TOOL_REGISTRY` uniqueness asserted at construction (`registry.ts#TOOL_BY_NAME` throws on duplicate); `providerVisibleTools` excludes only `placeholder:true` | `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState` |
| Handler | Maps every catalog product through `inputMarketQuote(state, product, suppliers, activeShocks, commodityMove)`; spreads `inputMarketExtras(state)` | `markets.ts:1683-1724`; `tools/registry/market-input-read.ts#inputMarketExtras` |
| Mutation | None (read-only; returns input `state`) | as above |
| Night caller | N/A read; quotes consume `state.supplyShocks.records` written by Night shock system (see 04) | `engine/supply-shocks.ts#createSupplyShockSystem` |
| State | `state.scheduled[kind=input_delivery]`, `state.inventory`, `state.market`, `state.supplyShocks` | `tools/registry/market-input-quote.ts#inputMarketQuote` |
| Observation | Per product: `unitPriceCents, priceMultiplier, commodityMovePct, bulkDiscounts, capUnits, onHand, inTransit, etaDay/etaYearIndex/etaTick, available, rationingPct, substitutes, strikeExposure, priceShockEvents, shockIds`; plus `inputOrdersInTransitCents, scheduledInputOrders, seedShortageAlerts, refugeTerms{requiredRefugePct:0.2,enablingTool:order_input}` | `market-input-quote.ts:111-143`; `market-input-read.ts:12-28` |
| Ledger/NAV | Read-only; `inputOrdersInTransitCents` sums scheduled `amountCents` (prepaid already debited) | `engine/input-market.ts#inputOrdersInTransitCents:1121` |
| Evidence class | source-verified | — |
| Gate verdict | **Partial** | see below |

`get_observation` also exposes `pendingInputs[] {productId,quantity,dueDay,dueYearIndex}`
for undelivered input orders and seed-shortage alerts via
`engine/observe.ts#buildObservation` → `engine/observe-views.ts:2896` and
`engine/input-market.ts#inputMarketObservation:1496` (active plant orders short of seed).

## Gate verdicts

- **Exposed: Pass (with schema caveat).** Exactly one entry; phase `*`.
  Per-tool fallback keys live in minified `tools/input-schema-fallbacks.json`
  (5 huge lines; `grep` overflowed) — exact provider schema for read args is
  not grep-verifiable here; handler reads no args, so risk is low.
- **Reachable: Pass.** Phase `*`, no prerequisite; catalog from session context.
- **Executed: Pass** (read path; dispatcher `invokeToolCore` validates then invokes).
- **Effective: Partial.** Quote price = catalog base × shock multiplier × macro
  (commodity leg only), shared formula with mutation — but quote `available`
  is `rationedSupplyQuantity(capUnits)` with no supplier-standing fill factor,
  whereas `placeInputOrder` fills ≈90% at neutral standing (see 02/05).
  Strike/price-shock seeded draws and standing price multiplier are also not
  quoted. An agent cannot predict exact filled quantity from this read.
- **Observable/recoverable: Partial.** Stock, queues, ETAs, shocks, rationing,
  substitutes and shortage alerts are visible. No field names the standing
  factor or expected fill for a requested quantity.
- **Settled/durable: Pass** (read-only; in-transit cents reconcile to prepaid ledger).
- **Repeatable/economical: N/A→Partial** (persona profit in 07).

## Trace notes

- `activeSupplyShocks(state.supplyShocks?.records, clock)` — if the shock system
  never ran, quotes silently show no shocks (see 04 for why it does run).
- `inputMarketQuote` picks supplier by `product.supplier_id` only; `order_input`
  allows caller `supplier` override, so a quote for the default supplier may
  not match an order placed with an alternate supplier (e.g. coop for chemicals).

Finding → **64-M3** (quote/mutation fill parity) in `findings-and-fixes.md`.
