# Stage 5 — Feed reserves (drought–pasture failure)

## Intent

`lat.md/nutrient-herd-detail.md` intends cover days to drive drought mortality settlement.

## Verified implementation

- `reserveCoverageDays` / `reserveCoverageDaysForHerd` (`engine/livestock-reserves.ts:272,286`) and `dailyMortality` (`:194`) price feed/water cover; `settleMortality` posts explicit integer head loss in the tick (`livestock-tick.ts:1195` area). `source-verified`.
- `droughtForageFactor` is observed (`observe-views.ts:2259`), and cover days are published (`observe-views.ts:2276`, `foundation.ts:264-273`). `source-verified`.

## Verdict

**Partial.** Mortality is settled but not attributed to drought in observation: there is no `droughtMortalityCents` readout (grep: zero matches). An agent cannot verify that preparation paid off beyond inferring it from head counts. Finding **F4** (LOW).

## Fix

Add `droughtMortalityCents` to the herd view, sourced from the same `droughtActiveForState` helper, so the realized cost of a failed drought plan is visible.
