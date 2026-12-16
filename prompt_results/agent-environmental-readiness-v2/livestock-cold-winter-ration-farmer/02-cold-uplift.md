# Stage 2 - Cold uplift

## What works (source-verified)

- `src/farmbench/engine/grazing.ts#RUMINANT_COLD_UPLIFT` is 0.12 and
  `#MONOGASTRIC_COLD_UPLIFT` 0.2 (the plan-05 +15-25% midpoint), applied below
  0 C to hay and silage per head per day inside `winterRationForHousing`.
- The livestock tick applies the cold uplift to ration demand (`livestock-tick.ts`
  lines 1358-1411) and `livestock-nutrition.ts` (line 50) reads the same winter
  budget for feed planning, so the demand raise is not advisory.
- Free-range feed uplift (0.1) and drought forage factors are separate, published constants.

## Gaps for an agent

- The uplift is a flat species-class (ruminant/monogastric) constant, not scaled by wind-chill or by how far below 0 C the day is (Low).
- The applied uplift is not published on the herd record, so the agent sees reserves fall without the reason (Low).

## Verdict

**Functional**: freezing weather really raises feed demand.
