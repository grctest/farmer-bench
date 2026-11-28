# Stage — Settlement and evidence

Audit lens: Lot grades and dressing yields set animal-product value; check which products and grading paths actually exist.

## What this stage checks

Does a fixed-seed year show value landing in cash/receivables/NAV, or is it cosmetic?

## Sources consulted (re-run)

`docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens 21, seed 3, deltaCents 55910); `src/farmbench/runner/lifecycle-drivers-environmental.ts:1167-1176`

Design intent: `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`.

## Verified result

PARTIAL — the committed lens is a synthetic wool lot (`{valueCents:120000,grade:'A'}` vs `{35000,'processing'}`), not a grading season; mechanic-level grade-to-cash is source-verified but not dispatcher-observed for this lens.

## Findings

Linked findings: [F-04](findings-and-fixes.md#f-04)

## Fix pointer

Replace the lane with a real `woolGradeForHerd`/`fishGrade`/yield driver and publish the seeded delta.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
