# Stage — Grade multipliers

Audit lens: Lot grades and dressing yields set animal-product value; check which products and grading paths actually exist.

## What this stage checks

Are `gradeMultiplier` / `GRADE_MULTIPLIERS` consumed by animal-product sales?

## Sources consulted (re-run)

`src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`, `#GRADE_MULTIPLIERS`; `animal-enterprises.ts#shearWool`, `#harvestFishPond`

Design intent: `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`.

## Verified result

WORKS — the bands are derived from the canonical grade-discount table and consumed by wool, carcass and fish settlement; caller labels are ignored.

## Findings

No open finding at this stage.

## Fix pointer

No change; retain the caller-price/label rejection coverage.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
