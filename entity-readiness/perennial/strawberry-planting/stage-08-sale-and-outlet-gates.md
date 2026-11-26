# Stage 8 — Sale and outlet gates (`strawberry`)

**Verdict: Not functional.** The only in-year perennial monetization loop is source-dead at sale.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Price `round(lot.valueCents/lot.quantity)`, no caller price | S | `perennial-blocks.ts#sellPerennialFruitLot:540`; `registry/perennial-blocks.ts:190–197` | pass |
| `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` | S | `perennial-blocks.ts:536–539`; `lender.ts#lienSaleGuard:650` | pass |
| Sale posts cash | S → fail | `perennial-blocks.ts:544` → `markets.ts#sellSpotLot:696–701` needs a quote; `#spotQuoteForLot:599–613` returns 0 for `strawberry` | fail P-01 |
| Strawberry has market quote | S | `markets.ts#marketPrice:445`, `#DEFAULT_PRICE_PROFILES:184`, `catalog/data/markets/markets.json` — no strawberry key | fail P-01 |
| No bypass outlet | S | `registry/markets-tool-sell-spot.ts:189–199` (unquoted crop → `INVALID_SALE`); `registry/manure.ts:48–75` (kg-only); `registry/markets.ts:658–675` | pass |
| Typed, non-destructive failure | S | `tool-codes.ts#classifyToolError:784`; `dispatcher.ts:1412–1429` | pass |

## Trace

`sell_perennial_fruit` (order 150.55, `field_work`, M/A/E; the only reachable in-year perennial sale tool) → single entry, no hidden prerequisite → handler `registry/perennial-blocks.ts:190–197` → `sellPerennialFruitLot` (lot identity, lien, integer unit price) → `sellSpotLot` throws `UNPRICED_CROP` before any ledger or inventory mutation → no Night → description claims lot value authoritative (`registry/perennial-blocks.ts:189`), contradicting `sellSpotLot` → no cash/receivable; the FRUIT lot stays in inventory NAV → invariants trivially hold. This is a source-verified impossibility: the one perennial that can bear in-year cannot monetize. Fix P-01 is required before any strawberry revenue can be claimed.
