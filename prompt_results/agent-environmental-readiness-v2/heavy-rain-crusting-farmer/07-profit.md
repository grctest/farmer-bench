# Stage 7 - Profit over a fixed-seed 365-day year

## What works

- The crust penalty reduces realized yield and therefore revenue, so avoiding
  heavy rain after planting or replanting early has a priced upside
  (source-verified in the yield chain of stage 6).
- Replant economics compare the remaining-season GDD path against second seed
  and pass costs (`src/farmbench/engine/varieties.ts#remainingSeasonGddForDay`,
  `replantAssumptionsFor`), so the decision is priced rather than cosmetic.
- `taxAuditNight`/scoring read the same ledger, so the year's outcome is one
  NAV number; no crust-specific score bonus exists (which is correct - the
  reward is through yield, not a hidden bonus).

## Not verified at runtime

No fixed-seed season was executed in this audit. Whether a given seed actually
rewards avoidance over replanting is a runtime question; the committed
reference-year artifact (`docs/reference/scripted-year-baseline.json`, seed 3,
120 lenses) is the closest committed evidence, and it is all-unprofitable, so
it cannot by itself prove a crust-response edge. Label: **historical /
committed-artifact**.

## Assessment

The loop is economically live: crust loss lowers yield, replanting costs cash
and capacity and recovers stand, and both settle through the same ledger.
What is missing for an agent is a decisive readout - the advice tool's stale
rain value (stage 4) can delay the replant past its deadline, which is exactly
where profit is lost. Fixing that is the highest-value change for this lens.
