# Stage 9 - Sell, cull and price by grade: not applicable

**Verdict: Partially functional** (source-verified; no dedicated sale-rejection code; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| No graded sale | no product/grade maps the dog (stage 8) | source-verified |
| Buy-side cap code | `WORKING_DOG_LIMIT_EXCEEDED` is specific and non-destructive | source-verified |
| Removal/disposal | the generic live-head sale accepts a dog at a 0c/head quote (no dog cull weight/price rows) and removes it; no dedicated transfer/sell rejection code exists (`registry-livestock.ts#sellLivestock`, `livestock-breeding.ts#defaultCullPriceCentsPerHead`) | source-verified |

## Findings

- GD-F02 (Low, corrected): a sale attempt is not rejected with a specific code. With no dog rows in `CULL_PRODUCT_BY_SPECIES` (`animal-enterprises.ts:148-156`) or the cull weight/price tables (`livestock-breeding.ts:116-140`), the quote is 0 (`:148-166`) and the sale settles `OK` at 0c/head with no cash posted (`registry-livestock.ts:2902-2916`). The dog is removed and its book value written off - a zero-price transfer, not a money mint, but not the expected specific rejection either.
- No money-mint path was found.
