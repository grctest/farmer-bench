# Stage — Fish grade

Audit lens: Lot grades and dressing yields set animal-product value; check which products and grading paths actually exist.

## What this stage checks

Does `fishGrade` change price or buyer acceptance through a public tool?

## Sources consulted (re-run)

`src/farmbench/engine/animal-enterprises.ts#fishGrade:286`, `#FISH_GRADE_MULTIPLIER`; `crop-animal-expansion.ts#sellFish:619`, `#get_fish_pond_status:648`

Design intent: `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`.

## Verified result

PARTIAL — `fishGrade` is live (`harvestFishPond`→`sellFish`→`settledLotPriceCents`) and `get_fish_pond_status` now publishes `gradeMultipliers` and the catalog provisional price; the grade itself and the health thresholds are still absent from `PondObservation` and the status tool.

## Findings

Linked findings: [F-02](findings-and-fixes.md#f-02)

## Fix pointer

Publish `projectedGrade` plus `FISH_GRADE_HEALTH_THRESHOLDS` on the pond view.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
