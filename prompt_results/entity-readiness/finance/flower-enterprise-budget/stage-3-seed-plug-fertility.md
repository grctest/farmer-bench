# Stage 3 - Seed/plug and fertility costs

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Seed SKUs | `seed-cut_flowers`, `plug-cut_flowers` | `catalog/data/products/seed.json:246`, `:278` | source-verified |
| Seed cost per acre | catalog seed rate x SKU price, or 10% of gross on the floor price | `catalog/economics.ts:89-120` | source-verified |
| Fertility indicator | `nitrogenCostCentsPerAcre` (130 lb/ac for cut flowers) | `catalog/economics.ts:123-137`; crop JSON `:42` | source-verified |
| Planting cost posting | variety `seedCostCentsPerAcre * field.acres` posted by the planting work order | `tools/registry-work-order-planting.ts:1037` | source-verified |
| Plug/transplant path | `engine/transplants.ts:51-66` has flower entries | source-verified |
| Nutrient application | `fertilizerNutrientApplication`, `applyCropNutrientUptake` exist for field operations | engine nutrient modules | source-verified |
| Enterprise budget | counts **no** seed, plug or fertility cost | `engine/flower-enterprise.ts:606-629` | source-verified |

## Trace

Seed and nitrogen are real catalog inputs and the planting path posts a seed cost to the ledger. But `flowerEnterpriseBudget` builds `costCents` from `labourCents + coolerCents` only (`flower-enterprise.ts:629`), so seed/plug and fertility never reach the enterprise margin. A cut cycle that spent seed and fertilizer therefore reports a margin that is too high by those amounts. The indicators also fall back to 10%-of-gross for seed when the SKU is floor-priced (`economics.ts:97-108`), so the seed figure itself is provisional.

## Verdict

**Partially functional.** The cost mechanics are live in the field/ledger path but disconnected from the enterprise budget (finding FBE-01).
