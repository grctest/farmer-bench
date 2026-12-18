# Stage 8 - Products and grading: none by design

**Verdict: pass.** No saleable product, grade, receivable or inventory lot can be minted from a guardian dog. This is the identity check the brief calls the most important one, and the product paths are closed in source. (The live-animal auction is a separate outlet and is reported in stage 9 as GD-10.)

## What the brief expects

- No meat, milk, eggs, hide or by-product enters inventory; no grade.
- `livestockSaleGate` and product paths expose no sellable output; no processor delivery or inventory lot can be minted from a dog; the 40,000c/head never appears as receivable or NAV asset value from a sale.
- Any product path that accepts the species is a money-mint finding.

## What the source does

- Catalog: `products: []`, `daily_product_units_per_head: 0`.
- `src/farmbench/engine/animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES` has no `guardian_dog` key.
- `collect` (`registry-livestock.ts#collectLivestock`) requires `animal.products.includes(productId)`; the dog list is empty, so every product is refused.
- `process_livestock` (`animal-care.ts`, order 92.5) resolves `CULL_PRODUCT_BY_SPECIES[species] ?? ''` -> empty product -> `UNKNOWN_PRODUCT`; naming another product fails the `animal.products.includes(productId)` check.
- `send_to_processing` (`src/farmbench/tools/registry/markets.ts`, order 66) reaches the generic else branch for a dog: `payoutPerHead = cullQuoteForHerd(...).priceCentsPerHead = 0` -> `payoutCents = 0` -> refused `INVALID_SALE` before any head or cash moves.
- `sellLivestockProduct` (`registry-livestock-sales.ts`) can only move products that exist as inventory lots; no dog lot exists. A caller-supplied `head` is refused unless the product is the species' matching cull product (`registry-livestock-sales.ts:1353-1371`), which the dog does not have.
- The product-unit accrual in the tick is `head * daily_product_units_per_head * sufficiency` = 0.
- No grade authority accepts the species (no carcass/egg/milk grade path).

## Trace

| Step | Public surface | Registration / availability | Handler | Engine mutation | Persisted state | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|
| Collect | `manage_livestock action=collect` | order 81 | `#collectLivestock` | none on refusal | none | product refusal | none | source-verified |
| Process | `process_livestock` | order 92.5 | animal-care handler | none | none | `UNKNOWN_PRODUCT` | none | source-verified |
| Processor | `send_to_processing` | order 66 | markets handler | none | none | `INVALID_SALE` | none | source-verified |
| Product sale | `sell_product` / `sellLivestockProduct` | livestock entry | `#sellLivestockProduct` | none without lot | none | no lot | none | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Dog catalog has no products | source-verified | `animals.json` |
| No cull product for the dog | source-verified | `animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES` |
| Collect and process refuse the dog | source-verified | `registry-livestock.ts#collectLivestock`, `animal-care.ts` process entry |
| Processor payout is zero and refused | source-verified | `markets.ts` `send_to_processing` |
| Product sale cannot remove dog head without a matching cull product | source-verified | `registry-livestock-sales.ts:1353-1371` |

## Findings

- No product money-mint found.
- **GD-16 (Medium)** and **GD-10 (Critical)** concern the *live-animal* outlets, not products: a dog can be removed for 0c or auctioned for cash.
- Prior **GD-F3** (no explicit "no saleable product" rejection code) remains a Low gap: refusals are generic (`UNKNOWN_PRODUCT`, `INVALID_SALE`) rather than a working-animal-specific code.
