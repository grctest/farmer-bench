# Stage 6 — Predation interplay (v4)

**Intended behavior (lat.md).** Guardian-dog walks should maintain predator-control efficacy, working alongside installed controls (`lat.md/livestock-systems.md#Predation and barn hygiene`).

**Works now.** The separate paid `guardian_dog` control genuinely reduces risk: `predationRisk` (`src/farmbench/engine/predation.ts:244-282`) applies `controlEfficacy` (`:229-205`) per installed control; `manage_predation` is reachable and v3's probe measured a risk drop from 0.00391 baseline to 0.00176 with a control.

**Broken / missing (SC-03).** `walk_guardian_dogs` only writes `speciesDetail.lastGuardianWalkYearIndex/Day` (`species-husbandry.ts:145-148`); no code in `predation.ts` reads those fields, and `controlEfficacy` uses calendar age and a static condition percentage, so walks cannot maintain or restore a control. The chore is disconnected from the system it is supposed to drive.

**Exact fixes.** Grant a freshness bonus to `guardian_dog` controls when the last walk is within the chore interval, decay `conditionPct` nightly so walks become an ongoing paid job, and publish the effective risk reduction in `manage_predation action=status`.
