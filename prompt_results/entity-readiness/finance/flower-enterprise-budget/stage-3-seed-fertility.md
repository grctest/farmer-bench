# Stage 3 - Seed/plug and fertility costs

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Catalog authority

- `seedCostCentsPerAcre` (`catalog/economics.ts`) multiplies the crop's seed rates by the
  paired seed SKU price, with a documented floor-price fallback at 10% of gross when the SKU
  sits on the one-cent ledger floor.
- `nitrogenCostCentsPerAcre` prices the reference N rate from the nitrogen product.
- `fertilizerNutrientApplication` and `applyCropNutrientUptake` (`engine/nutrient-*.ts`)
  drive field nutrient application and depletion from state.
- Input purchases post once on delivery through `postLedgerEntry` (`registry/inputs.ts`,
  `NEEDS_INPUT_DELIVERY` gate), so a caller cannot supply a zero-cost input.

## Enterprise attribution

`flowerEnterpriseBudget` (`engine/flower-enterprise.ts`) builds its cost stack from exactly
four lines: `labour`, `cooler`, `packing`, `cullLoss`. There is **no** seed/plug line and
**no** fertility line. The per-acre catalog estimates exist but are not joined into the
enterprise budget, and the actual input/nutrient ledger postings are not attributed to the
flower fields or cuts.

Consequence: the reported `marginCents = revenue - (labour + cooler + packing + cullLoss)`
is overstated by the whole seed/plug and fertility cost of the enterprise. This is FBE-07
(High) with a fix in `flower-enterprise.ts#flowerEnterpriseBudget` (add `seed` and
`fertility` provenance lines from the input-delivery and nutrient-application postings, or
from `seedCostCentsPerAcre`/`nitrogenCostCentsPerAcre` x planted acres with a declared
provenance).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Seed/N priced from catalog | `catalog/economics.ts#seedCostCentsPerAcre`, `#nitrogenCostCentsPerAcre` | source-verified |
| Inputs post on delivery | `registry/inputs.ts` | source-verified |
| Budget stack omits both | `flower-enterprise.ts#flowerEnterpriseBudget` costStack | source-verified |

## Verdict

Partially functional: the cost authorities exist, but the enterprise budget does not consume them.
