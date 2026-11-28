# Stage — Wool price

Audit lens: Lot grades and dressing yields set animal-product value; check which products and grading paths actually exist.

## What this stage checks

Is `WOOL_CENTS_PER_LB` applied to a settled payment?

## Sources consulted (re-run)

`src/farmbench/engine/animal-enterprises.ts#WOOL_CENTS_PER_LB:24`, `#shearWool:252`; `catalog/data/products/livestock.json`

Design intent: `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`.

## Verified result

WORKS — line 252 multiplies `quantityLb * WOOL_CENTS_PER_LB * gradeMultiplier(grade)` on a real receivable/cash path; book value and cash happen to agree at 113c but come from two sources.

## Findings

Linked findings: [F-05](findings-and-fixes.md#f-05)

## Fix pointer

Derive `WOOL_CENTS_PER_LB` from the catalog product price to remove the duplicated authority.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
