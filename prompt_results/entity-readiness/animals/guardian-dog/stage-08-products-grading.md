# Stage 8 - Products and grading: none by design

**Status: Partially functional (source-verified).** The dog mints no product, grade or inventory lot through the product/processor paths, but the auction outlet prices live head, which is the one cash-for-dog leak (GD-04, stage 9).

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| No saleable product | `sell_product`, `collect` | `animals.json` dog `products: []`; `registry-livestock.ts#DAILY_COLLECT_PRODUCTS` has no dog; `speciesForLivestockProduct` maps no dog product | none | n/a | none | source-verified |
| No cull/processor product | `send_to_processing`, `cull` | `animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES` has no dog; processor derives product from that map | none | n/a | none | source-verified |
| No inventory lot from a dog | all | no writer mints a dog product lot (search: no dog product id in the product catalog) | none | n/a | none | source-verified |
| 40,000 c never a receivable from a sale | `auction` | see GD-04: the auction books a `livestock_sales`/cash entry at book value | ledger | n/a | cash | source-verified |
| No grade | n/a | no dog grade helper; `processorDeliveryAcceptance` not reached | n/a | n/a | n/a | source-verified |

## Trace

A dog has no catalog product, no daily product units, no cull product and no grade. The collect, product-sale and processor paths therefore refuse or never reach it. The exception is the live auction path, which does not consult a product and prices the herd from `herd.valueCents`.

## Findings

- **GD-04 (Critical):** the auction outlet pays cash for a guardian dog - see stage 9.
