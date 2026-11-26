# Stage 8 — Sale and outlet gates (`grape`)

**Verdict: Not functional.** The advertised sale cannot settle for any orchard fruit id.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Price from `round(lot.valueCents / lot.quantity)`, no caller price | S | `perennial-blocks.ts#sellPerennialFruitLot:540`; `registry/perennial-blocks.ts:190–197` | pass |
| `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` | S | `perennial-blocks.ts:536–539`; `lender.ts#lienSaleGuard:650` | pass |
| Sale posts cash | S → fail | `perennial-blocks.ts:544` → `markets.ts#sellSpotLot:696–701` needs `spotQuoteForLot().priceCentsPerUnit > 0`; `#spotQuoteForLot:599–613` returns 0 for unquoted crops | fail P-01 |
| Grape has a market quote | S | `markets.ts#marketPrice:445`, `#DEFAULT_PRICE_PROFILES:184`, `catalog/data/markets/markets.json` — no grape key | fail P-01 |
| Other outlets enforce the same gates | S | `registry/markets-tool-sell-spot.ts:189–199`; `registry/manure.ts:48–75`; `registry/markets.ts:658–675` | pass, no bypass |
| Failure typed and non-destructive | S | `ToolInputError` → `VALIDATION_ERROR` (`tool-codes.ts:784`); `dispatcher.ts:1412–1429` | pass |

## Trace

`sell_perennial_fruit` (order 150.55, `field_work`, M/A/E) → one entry, no hidden prerequisite → handler `registry/perennial-blocks.ts:190–197` → `sellPerennialFruitLot` finds lot, checks `isPerennialCropId`, positive quantity and lien, computes integer unit price → `sellSpotLot` throws `UNPRICED_CROP` before ledger/inventory mutation → no scheduler/Night → tool description claims lot value authoritative (`registry/perennial-blocks.ts:189`), contradicting the quote requirement → no cash or receivable posts; lot stays in NAV → invariants trivially hold. Source-verified impossibility; fix P-01 required before any fruit revenue can be claimed.
