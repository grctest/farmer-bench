# Stage 3 - Wool price

Trace `WOOL_CENTS_PER_LB`; is the rate applied to a settled payment?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Constant | `WOOL_CENTS_PER_LB = 113` | `src/farmbench/engine/animal-enterprises.ts:31` | source-verified |
| Engine wool value | `quantityLb * WOOL_CENTS_PER_LB * gradeMultiplier(grade)` | `src/farmbench/engine/animal-enterprises.ts:285-289` | source-verified |
| Tool wool value | same formula | `src/farmbench/tools/registry/animal-care.ts:633-638` | source-verified |
| Wool cash settlement | `product.base_price.amount_cents * quantity * ...` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1102-1109` | source-verified |
| Reported unit price | `priceCentsPerUnit: product.base_price.amount_cents` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1403` | source-verified |

## Trace

`WOOL_CENTS_PER_LB` is live: shearing stamps the wool lot's `valueCents` from it, multiplied
by the lot grade. But the wool cash payment is computed from the **catalog base price**, not
from that lot value. Grade still reaches cash through `lotQualityMultiplier`
(`registry-livestock-sales.ts:559-574`). The constant therefore drives book value / NAV at
shearing, not the payment rate itself.

## Verdict

Partially functional: rate is live on a valuation path, but not the settlement rate
(see F21-1).
