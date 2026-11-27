# Stage 7: Public sale

**Auditor question.** Call sellLivestockProduct; confirm the engine-derived quote is used and caller prices rejected.

## Design claim

The public sale must not honour a caller-supplied price or welfare label.

## Source-verified evidence

`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (`:356`) rejects any of `PRODUCT_PRICE_ARGS` (`:176,391-397`) with `INVALID_SALE`. It ignores caller `honeyGrade`, `buyerStanding`, `scc`, `grade`, etc. (`:363-385`), derives welfare from persisted herds (`:807-825`), and prices from `product.base_price.amount_cents` (`:975`). The dispatcher entry is `sell_product` (`tools/registry/markets.ts:654`) with schema fallback including `transport`/`weightKg` (ignored).

## Runtime / artifact evidence

Source-verified; committed `certification_welfare_sale` mechanic scenario uses `sell_spot` (artifact-backed). No independent dispatcher replay of a welfare-priced livestock sale.

## Verdict

**WORKS — engine quote used, caller prices rejected.**

## Fix

None.

