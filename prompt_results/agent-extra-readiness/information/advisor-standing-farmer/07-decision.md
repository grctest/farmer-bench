# Stage 7 — Decision

Question: does reweighted advice change a real `plant_field` or `spray_field` work order?

## What works

- Reputation (a different signal) does reach decisions: buyer standing shifts sale prices and spray-buffer pricing uses neighbour standing (`src/farmbench/tools/work-order-planning.ts#pricedSprayStandingMultiplier`).
- `get_advice` price signals can move a spot sale within 1%.

## What is broken or missing

- No plant or spray work order reads the farm standing band or `standingWeight`. `get_field_status` exposes no standing field. Because the weight changes nothing, a band change cannot alter a work order - the suspected seam is confirmed (F1).

## Evidence

- Source-verified: grep shows no `StandingBand` consumer outside `advisories.ts` and the tool reads.
