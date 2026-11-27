# Stage 8 — Products and grading: none by design

**Verdict: Fully functional (no money-mint path found).** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Catalog `products: []` for guardian_dog | `src/farmbench/catalog/data/animals/animals.json:139` | source-verified |
| No product maps to guardian_dog | `src/farmbench/tools/livestock/registry-livestock-sales.ts:104-129` (`speciesForLivestockProduct`) | source-verified |
| Only non-animal product exemption is honey | `registry-livestock-sales.ts:153-155` | source-verified |
| No `CULL_PRODUCT_BY_SPECIES.guardian_dog` | `src/farmbench/engine/animal-enterprises.ts:128-137` (absence) | source-verified |
| No sale lot minted at purchase | `registry-livestock-sales.ts:1710-1809` (genetics + forecast only when breedingSpecies≠null) | source-verified |

## Full trace

- **Public tool / exact schema.** `sell_livestock_product` requires a catalog product; `guardian_dog` is not a product id and is not mapped to any animal product.
- **Handler / engine mutation.** No handler creates a `guardian_dog` inventory lot; no grade or price is computed for the species.
- **Night caller.** None.
- **State + invariants.** Herd value is a capital asset only; no receivable from a dog.
- **Observation / alert.** Herd status shows no saleable output.
- **Ledger / NAV.** 40000¢ appears only as a debit/capital; no credit from sale.
- **Exact source symbols.** `speciesForLivestockProduct` `registry-livestock-sales.ts:104`; `NON_ANIMAL_LIVESTOCK_PRODUCTS` `:153`; `CULL_PRODUCT_BY_SPECIES` `animal-enterprises.ts:129`.
- **Evidence class.** source-verified (absence verified by targeted search); no runtime probe.

## §3 specific checks

- No `processorDeliveryAcceptance` or inventory-lot path accepts guardian_dog at source.
- No Critical money-mint finding: the 40000¢ value never appears as a receivable or NAV asset from a sale.
