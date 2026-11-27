# Stage 7 — Profit

**Question**: does a fixed-seed 365-day year reward avoiding or replanting crusting, or is emergence loss cosmetic?

## Structural assessment (source-verified, not a run)

The crusting mechanic is **not cosmetic**. It changes three settlement-relevant quantities:

1. `emergedPlantsPerAcre` is reduced by `crustingEmergenceLossFraction` (`crop-zones.ts#cropWeatherStress:1444-1458`).
2. `crustEmergenceFactor` multiplies physical quality in yield settlement (`agronomy.ts:1279`), which flows into graded yield and cash at harvest.
3. Replanting has a real second seed cost and GDD feasibility gate (`registry-work-order-planting.ts:604-626`, `replantEconomics`), with a reduced yield fraction (0.75) — so the agent faces a genuine economic trade, not a free reset.

A season-level profit comparison was **not executed**; no claim about the sign or size of the net benefit at seed 1 is made here. The public CLI/provider path would be needed (`farmbench smoke --seed 1` or a scripted season), which would write run artifacts outside this output folder and was excluded by scope.

## Conditions that can make the edge unprofitable despite the mechanics being live

- The field-level replant dead-end (stage 5) means an agent using only field-scope `plant` cannot recover a crust-thinned stand at all — the year is forced to accept the loss.
- The calendar-basis mismatch (stage 4) can trigger a false replant recommendation early, causing a second seed cost on a stand that was actually past the replant deadline.
- The stale morning rain accumulator (stage 1) can make the agent miss the crust risk until the alert fires after the damage.

## Fix / verification request

After the stage 4/5 fixes land, run two fixed-seed scripted seasons (seed 1, identical actions except `replant: true` on the crust day) and compare terminal NAV via `snapshot()`/`buildLeaderboard` basis. Publish the delta as evidence that avoidance/replant is rewarded; do not assert a profit number from this audit.
