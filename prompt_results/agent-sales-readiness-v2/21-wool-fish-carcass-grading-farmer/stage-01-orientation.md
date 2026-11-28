# Stage — Orientation

Audit lens: Lot grades and dressing yields set animal-product value; check which products and grading paths actually exist.

## What this stage checks

Does `buildObservation` expose wool, fish and carcass lots with grade and dressing yield before sale?

## Sources consulted (re-run)

`lat.md/livestock.md`; `src/farmbench/engine/observe.ts#buildObservation`; `observe-views.ts#saleableLots`, `#PondObservation`

Design intent: `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`.

## Verified result

PARTIAL — carcass/wool lots are surfaced; `PondObservation` (observe.ts:1011-1019) carries health/harvest readiness but no grade, and no lot field carries a dressing yield.

## Findings

Linked findings: [F-02](findings-and-fixes.md#f-02), [F-03](findings-and-fixes.md#f-03)

## Fix pointer

Publish projected fish grade and a state-derived dressing yield on the lot; price saleable animal lots from the product catalog.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
