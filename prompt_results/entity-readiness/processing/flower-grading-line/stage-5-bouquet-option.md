# Stage 5 — The bouquet value-added option

Verifies bouquet assembly consumes graded bunches, posts cost and has its own price.

| Claim | Evidence | Class |
|---|---|---|
| Bouquet line defined and priced | `engine/value-added-processing.ts#PROCESSING_LINES.bouquet:146-158` (1.8M¢ capital, 160kg/day, 40min/kg, 4200¢/kg register) | source-verified |
| Reachable via exact tool | `build_processing_line` + `process_value_added_batch` (`tools/registry/value-added-processing.ts:18-87`) | source-verified |
| Input bunches required | `processValueAddedBatch` rejects unknown lot, zero quantity, `UNKNOWN_PRODUCT` for wrong input (`:588-613`); aliases `cut_flowers`/`sunflower_flowers` (`:156`) | source-verified |
| Cost posted from source | labour `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE=25` + energy (`:659-666`), `postLedgerEntry` (`:723-742`) | source-verified |
| No free mint | `NO_PROVENANCE` when source value ≤0 (`:687-689`); output value = consumed value + cost (`:690-694`) | source-verified |
| Source-derived price | `finishedGoodPriceCentsPerKg('processed_bouquet')` → 4200 (`value-added-processing.ts:195-203`) | source-verified |

**Trace:** `build_processing_line` → `process_value_added_batch {lotId}` → consume flower bunch lot → mint `processed_bouquet` kg lot → `sell_direct`/`sell_product` register price. Packaging consumable is not a separate posting (note in stage 8).
**Verdict:** PASS — bouquet is wired, not advisory.
