# Stage 8 — Sale and outlet gates (`cherry`)

**Verdict: Not functional.** Advertised sale cannot settle for orchard fruit.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Price `round(lot.valueCents/lot.quantity)`, no caller price | S | `perennial-blocks.ts#sellPerennialFruitLot:540`; `registry/perennial-blocks.ts:190–197` | pass |
| `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` | S | `perennial-blocks.ts:536–539`; `lender.ts#lienSaleGuard:650` | pass |
| Sale posts cash | S → fail | `perennial-blocks.ts:544` → `markets.ts#sellSpotLot:696–701` needs a quote; `#spotQuoteForLot:599–613` returns 0 for `cherry` | fail P-01 |
| Cherry has market quote | S | `markets.ts#marketPrice:445`, `#DEFAULT_PRICE_PROFILES:184`, `catalog/data/markets/markets.json` | fail P-01 |
| No bypass outlet | S | `registry/markets-tool-sell-spot.ts:189–199`; `registry/manure.ts:48–75`; `registry/markets.ts:658–675` | pass |
| Typed, non-destructive failure | S | `tool-codes.ts#classifyToolError:784`; `dispatcher.ts:1412–1429` | pass |

## Trace

`sell_perennial_fruit` (order 150.55) → single entry, no hidden prerequisite → handler `registry/perennial-blocks.ts:190–197` → `sellPerennialFruitLot` (lot identity, lien, integer unit price) → `sellSpotLot` throws `UNPRICED_CROP` before posting → no Night → description claims lot value authoritative (`registry/perennial-blocks.ts:189`), contradicting the quote requirement → no cash/receivable; lot remains in NAV → invariants trivially hold. Source-verified impossibility; fix P-01 required before fruit revenue.
