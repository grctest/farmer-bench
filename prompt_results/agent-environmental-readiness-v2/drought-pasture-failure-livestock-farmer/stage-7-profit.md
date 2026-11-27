# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward drought preparation and aid, and punish neglect through mortality?

**Status:** source-derived prediction only; **no runtime probe was executed**, no provider invoked.

**Source-verified profit levers:**
- Punish: 1.5× water demand (`livestock-tick-helpers.ts:330`) plus 0.1× pasture regrowth (`grazing.ts:108,171`) reduce sufficiency → `conditionDrift` and `settleMortality` (`livestock-tick.ts:1195`) cut health and integer head. Full-dump/winter paths also scale feed need.
- Reward: `dip`/reserve care and `claim_disaster_aid` pay into a 45-day receivable (`registry/disaster-aid.ts:205-244`); `reserveCoverageDays` gives advance warning (`observe-views.ts:2230`); `waterSourceDroughtAvailability`/`wellCapacityMm` price drought discounts on irrigation (`water-rights.ts:273-280`).
- Counterfactual status: `lat.md/environmental-systems.md#Environmental readiness integration` cites paired `evaluateEnvironmentalLenses` counterfactuals, but no drought-specific managed-vs-neglected result is published in `lat.md/`.

**Verdict:** The mechanics are consequential by construction, but the F1 authority split can make the season *look* safe in observation while losses accrue — the agent cannot reliably be rewarded for preparation it cannot see. Fix F1/F2 before judging profit.

**Fix:** publish a `drought_survival` paired counterfactual and a realized `droughtMortalityCents` in the herd view.
