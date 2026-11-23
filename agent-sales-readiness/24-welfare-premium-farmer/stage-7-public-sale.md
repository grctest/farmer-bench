# Stage 7 — Public sale

`sell_product` is a genuine public sale route: it normalises product aliases, rejects caller-supplied prices, derives the quote from the product catalog, applies the live welfare multiplier and posts cash. `send_to_processing` is the companion receivable route with the same welfare math. The gaps are argument fidelity — `channel:'processor'` and `transport` are advertised but inert on `sell_product`, `pickupDay` is inert on `send_to_processing` — and the fact that the two routes implement different processor gates.

## What works

- `sell_product` is registered at `src/farmbench/tools/registry/markets.ts:1033-1039` and normalises `product`/`productId`/`crop`/`product_id` before dispatch (`:1041-1047,1117-1119`); `sellLivestockProduct` is the shared handler (`src/farmbench/tools/livestock/registry-livestock-sales.ts:148-728`, re-exported at `src/farmbench/tools/livestock/registry-livestock.ts:1450`). [[lat.md/tool-plumbing#Livestock sales and processing]]
- **Caller prices are rejected.** `PRODUCT_PRICE_ARGS` enumerates `price`, `priceCents`, `price_cents`, `priceCentsPerUnit`, `pricePerUnit`, `unitPriceCents`, `pricePerKg`, `priceCentsPerKg` (`registry-livestock-sales.ts:100-110`); if any is present the handler returns `INVALID_SALE` with the offending field and reason `'product price is catalog-controlled'` (`:156-168`). Finished-good sales similarly report `ignoredArgs` (`markets.ts:1063-1075`).
- **The engine quote is used.** Base price comes from `context.catalog.products` (`registry-livestock-sales.ts:169-174`) and is multiplied by units-per-price-unit, certification premium, `welfareMultiplier`, honey/grade and shell multipliers (`:213-254,551-557`). Quantity is validated against real inventory lots (`:255-265,612-641`).
- Sale-side gates are real: residue testing can return `RESIDUE_REJECTED` with a fine and a −10 buyer-standing hit (`:266-348`), quarantine blocks (`:365-375`), milk withdrawal/SCC/cooler blocks (`:381-437`), and certification audits can catch unsupported claims (`:349-360`). [[lat.md/compliance-trade#Food safety]]
- Settlement is a real double-entry posting: `cash` debit plus inventory book-value and `livestock_sales` entries (`registry-livestock-sales.ts:643-671`), with `finance.cashCents` recomputed from the ledger (`:673-685`). `send_to_processing` likewise books `receivables`/`livestock_sales` (`markets.ts:1556-1572`). Both domains allow `dry_run` previews (`src/farmbench/tools/registry.ts:191-202`). [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- **`channel:'processor'` is inert.** `sellLivestockProduct` validates `channel` only for `honey_extracted` (`registry-livestock-sales.ts:175-211`) and sets `saleChannel = product.id === 'honey_extracted' ? channel : ''` (`:212`). For meat/eggs/milk the channel is discarded, so an agent following the doc comment on `processorPickupFromSale` gets immediate cash with no processor gate or receivable. [[lat.md/tool-plumbing#Livestock sales and processing]]
- **`transport` is advertised but unused.** The `sell_product` fallback schema includes `transport` and `transportCondition` (`input-schema-fallbacks.json`), but `sellLivestockProduct` never reads them — transport pricing lives only in `transportWelfare` on the cull/auction paths (`src/farmbench/tools/livestock/registry-livestock.ts:1348-1360`; `registry-livestock-depth.ts:278-283`).
- **`pickupDay` is advertised but unused.** The `send_to_processing` fallback carries `pickupDay`/`pickup_day`; the handler hardcodes a 14-day due offset (`markets.ts:1544`).
- **Grade/buyer terms are not pre-sale observables.** `sell_product` reports `productQualityMultiplier` only after the sale (`registry-livestock-sales.ts:687-726`), and `buildObservation` exposes no grade or per-unit price (Stage 1); the agent cannot compare expected versus realised welfare value before calling the tool. [[lat.md/tool-domains#Schema fallbacks]]
- **Buyer standing moves on revenue, not welfare.** `recordSaleReputation('processor', revenueCents)` gives +1/+2 by sale size (`src/farmbench/engine/reputation.ts:154-161`) and `reputationPriceMultiplier` is not used in this handler, so high-welfare sales do not earn better terms here even though standing is published in `Observation.reputation` (`observe.ts:518-523`).

## How to fix

- Honour `channel:'processor'` in `sellLivestockProduct`: when requested, call `processorDeliveryAcceptance` and `processorPickupFromSale` and book a `processing` receivable instead of immediate cash, or reject the channel explicitly with an `enablingTool` pointing at `send_to_processing`.
- Remove `transport`/`transportCondition` from the `sell_product` fallback keys, or wire them through `transportWelfare` into the sale payout and data payload.
- Use `pickupDay` from the input when building the scheduled item at `markets.ts:1544-1555`, bounded to the 365-day horizon.
- Publish a pre-sale quote tool (or extend `get_welfare_report`) returning `{ catalogPriceCents, welfareMultiplier, expectedRevenueCents, gradeMultiplier, slotDay }` so the agent can see terms before mutating state.

## Evidence

Source-verified: `markets.ts:1033-1039,1041-1047,1063-1075,1117-1119,1556-1572`; `registry-livestock-sales.ts:100-174,175-254,266-437,551-557,612-726`; `registry-livestock.ts:1348-1360,1450`; `registry-livestock-depth.ts:278-283`; `registry.ts:191-202`; `reputation.ts:154-161`; `observe.ts:518-523`; `input-schema-fallbacks.json` keys for `sell_product`/`send_to_processing`. Runtime probe unavailable (folder README F-11).
