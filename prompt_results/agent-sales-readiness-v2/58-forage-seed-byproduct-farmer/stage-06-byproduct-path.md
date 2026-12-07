# Stage 6 - Byproduct path

`sellLivestockProduct` byproducts: is there a live byproduct sale, or does it no-op?

## Gate verdict

**Not functional as a byproduct sale.** There is no byproduct branch; only catalog livestock
products settle.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Handler | `sellLivestockProduct` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:401` | source-verified |
| Category gate | must be `product.category === 'livestock'` | `registry-livestock-sales.ts:448-453` | source-verified |
| Species map | `isMappedLivestockProduct` required | `registry-livestock-sales.ts:454-463` | source-verified |
| Byproduct branch | none (`byproduct` does not appear in the handler) | `registry-livestock-sales.ts` | source-verified |
| Digestate | apply-only, not sold | `src/farmbench/engine/diversified-enterprises.ts:318-325` | source-verified |
| Byproduct gate | `byproductSaleGate` used at direct/specialty only | `market-channels.ts:422`; `markets-specialty.ts:912` | source-verified |

## What works

- Milk, eggs, wool, honey and meat lots settle at catalog prices.

## What is broken

- A byproduct lot (seed, digestate, or any non-livestock coproduct) is rejected `UNKNOWN_ID` by this
  handler; the only byproduct handling is a refusal gate plus `apply_digestate`.

## Fix

Add an explicit byproduct outlet (or document in observation that coproducts are applied, not
sold) and route it through `byproductSaleGate` so the decision is one authority.
