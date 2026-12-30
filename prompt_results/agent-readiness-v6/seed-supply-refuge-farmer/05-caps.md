# 05 — Caps

Stage verdict: **Partially functional** (source-verified).

Category caps and positive-integer quantity checks exist and are applied on the order path. However the cap is a per-order fill cap, not a real supply position: `available` never subtracts on-hand or in-transit stock, and the persisted stock seam is never populated in normal runs, so an agent can accumulate unlimited seed by repeated orders. The quote's `onHand` also misses variety-specific lots.

## Complete trace

| Field | Value | Evidence class |
|---|---|---|
| Public tool | `order_input` (`inputs.ts:158`) and `get_input_market` (`markets.ts:2530`) | source-verified |
| Cap authority | `INPUT_STOCK_CAPS` (`input-market.ts:274`): `seed:20_000_000`, `fertilizer:1_000_000`, `crop_protection:50_000`, `feed:500_000`, `fuel:50_000`, `soil_amendment:500`, … | source-verified |
| Stock position | `state.extendedSystems?.inputMarket?.stock` read at `input-market.ts:676` and `market-input-quote.ts:138`; no writer exists (grep across `src/`, excluding tests: only invariants/readers), so normal runs use the category cap | source-verified |
| Quantity validation | `placeInputOrder` (`input-market.ts:627-634`): requires `Number.isSafeInteger(quantity) && quantity > 0`, returns `VALIDATION_ERROR` otherwise; `order_input` also runs Ajv via `validateToolArgs` | source-verified |
| Order fill | `inputAvailability(orderStock, quantity, supplierScore/100)` (`input-market.ts:176`) returns `round(min(stock, quantity) * (0.8 + 0.2*score/100))`; `placeInputOrder` then applies strike/shock rationing and floors (`input-market.ts:686-700`) | source-verified |
| On-hand / incoming read | `inputMarketQuote` (`market-input-quote.ts:171-193`) reports `onHand` per product id and `inTransit` from matching scheduled rows; `eta*` rows are computed from `scheduledInputEta` | source-verified |
| Buffer/hoarding limit | none on farm holdings; `available` is `capUnits`-derived and never subtracts `onHand`/`inTransit` | source-verified |
| Invariants | `assertScheduledItems` (`invariants-extra.ts:865-905`) requires positive integer `quantity` and `amountCents`; `assertStateInvariants` requires unique lot/schedule ids and cash/ledger agreement (`invariants.ts:286`) | source-verified |
| Ledger/NAV | cap does not post; fill posts prepaid at cost (`input-market.ts:915-940`) | source-verified |

### Source-derived hoarding arithmetic

A neutral farm's 100,000-seed order fills 90,000 (factor 0.9). Repeating the order adds another 90% of the request from a fresh `capUnits` budget; nothing subtracts the 90,000 already scheduled or on hand. After two orders an agent can hold 180,000 seed with no stated holding cost or cap. The quote's `available` stays at `round(0.9 * 20_000_000) = 18_000_000` regardless of existing farm inventory. Evidence class: source-verified.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | Pass — caps are read on quote and order | source-verified |
| Reachable | Pass — no extra prerequisite; persisted seam optional | source-verified |
| Executed | Pass — positive safe-integer checks run | source-verified |
| Effective | Partial — per-order cap applies; no cumulative stock drawdown, no holding cap | source-verified |
| Observable | Partial — `onHand`/`inTransit` exist but `onHand` misses `seed-<crop>::<variety>` lots | source-verified |
| Settled/durable | Pass — no cap state persists; ledger posts once | source-verified |
| Repeatable/economical | Partial — repeated partial orders accumulate without bound | source-verified |

## Findings in this stage

- **SSR-06 (Medium):** no cumulative stock position: `available` ignores `onHand`/`inTransit`, `state.extendedSystems.inputMarket.stock` is never written, and `onHand` filters exact `productId` only, hiding variety seed lots. Fix: derive an orderable amount from `cap - onHand - inTransit` (using the product family prefix) and, if hoarding is meant to be bounded, enforce a farm-level seed holding cap or inventory carrying cost.
- **SSR-04 (Medium):** the 0.9 neutral availability factor caps every order below the requested quantity even when supply is abundant; fix by separating standing from availability or normalising the neutral score to 100.

No runtime probe was executed for this stage.
