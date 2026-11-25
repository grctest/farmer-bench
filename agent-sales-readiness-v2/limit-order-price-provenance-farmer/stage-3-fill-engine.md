# Stage 3 — Fill engine

The prompt asks whether any live caller fills a resting limit or stop order against the daily close. **Yes for limits, no for stops.** `settleLimitOrdersNight` is a real, wired night engine that fills resting limit rows at the engine quote, settles cash through `sellSpotLot`, records buyer standing and expires stale orders. This reverses v1 F-02 for the limit half of the surface.

## What works

- `settleLimitOrdersNight` (`src/farmbench/engine/market-system.ts:922-1013`) filters `state.scheduled` for `kind === 'limit_order'` (`:926`) and is invoked in the market system's night branch at `:254`, so it runs every Night of the 365-day clock. [[lat.md/simulation#Phase clock]]
- It resolves a saleable bushel lot by explicit `inventoryLotId`, then `productId`, then the first `bu` lot (`:929-938`), and requires `quoteCents >= limitCents` with positive quantity (`:939-944`). The executed price is the **engine quote**, not the caller's limit.
- The fill calls `sellSpotLot` (`:965-972`) with the engine quote and posts a deduplicated `LIMIT_ORDER_FILLED` notice (`:974-984`), then `recordSaleReputation` (`:985`).
- Unfilled orders past `dueDay` emit a `LIMIT_ORDER_EXPIRED` notice (`:986-1005`). Tests assert fill and expiry behaviour (`tests/unit/engine/p0-markets-core-integrity.test.ts:304,327`). [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **F-04 — no stop fill:** `src/farmbench/engine/marketing-contracts.ts:1250-1255` still parks the stop-price-path seam; no tool or night branch handles a stop trigger.
- The fill is a single nightly close comparison; there is no intraday path or partial-fill schedule, so a limit far from the close either fills fully or not at all. This is a model limitation, not a wiring defect, but it constrains the persona's "limit/stop price path" thesis.
- The number of fills in the committed full-year reference is not published; the named `limit_order_fill` mechanic scenario records `profitCents: 0` (stage 8).

## How to fix

- Implement a `stop_order` kind with a `triggerCents` band and a nightly branch beside `settleLimitOrdersNight`, or remove stop language from the docs if it is intentionally out of scope.
- Publish the per-seed limit-fill count and cash in the reference artifact so a full-season fill path is evidenced rather than inferred.

## Evidence

Source-verified: `market-system.ts:254,922-1013`; `marketing-contracts.ts:1250-1255`; `tests/unit/engine/p0-markets-core-integrity.test.ts:304,327`; `docs/reference/scripted-year-baseline.json`. Runtime probe unavailable (EIO), see folder README.
