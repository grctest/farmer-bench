# Survivor projection: `survivorsAfterDays` and `cohortSurvivorProjection`

Design reading: `lat.md/livestock.md#Herds` says `survivorsAfterDays` "projects surviving head
from the calibrated baseline and is advisory only — it is not the settlement authority inside
`settleMortality`, so never credit it with an actual death or sale". The same paragraph repeats
that it "answers a 'how many would survive N days' question for planning and calibration only
— it reads the same baseline but returns a number nobody posts". `lat.md/livestock-systems.md#Genetics
and breeding` groups it with the other pure helpers.

## Source map (source-verified)

- `survivorsAfterDays` — `src/farmbench/engine/calibrated-livestock.ts:292-301`. Pure:
  `max(0, head * (1 - dailyMortalityRate) ** days)` from `SPECIES_LIFECYCLE_BASELINES`; it
  returns a bare number and touches no state.
- `cohortSurvivorProjection` — `calibrated-livestock.ts:303-320`. Wraps the same number and
  returns `{ head, projectedSurvivors, projectedLosses, advisoryOnly: true }`.
- Re-export: `src/farmbench/engine/livestock.ts:5` (engine barrel) exports
  `cohortSurvivorProjection`. It is not part of the public `engine-livestock.ts` facet.
- Callers: none. A repository search finds no import or call of either `survivorsAfterDays`
  or `cohortSurvivorProjection` outside `calibrated-livestock.ts` and the barrel re-export.
  No tool exposes it, and no tick system calls it.

## Contrast: the live mortality authority

`settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts:387-...`) is the only live
mortality settlement. It returns `mortalityHeadLost`, `mortalityDebt` and the loss rates from
`dailyMortality` (head, condition, health, feed/water sufficiency), thermal, disease, mastitis,
neonatal, grazing and overstock terms, and is called from `advanceHerdForTick`
(`src/farmbench/engine/livestock-tick.ts:1560`) on the Night path. `advanceHerdForTick` is in
turn called only by the live livestock system (`src/farmbench/engine/livestock.ts:579`).

The 126-day growth curve is likewise separate: weight comes from
`livestock-growth.ts#weightAtAgeKg`/`SPECIES_GROWTH_CURVES` and the calibrated FCR helpers, not
from the survivor projection. `survivorsAfterDays` reads only `dailyMortalityRate` from the
baseline record; it cannot overwrite a growth curve or a survivor count because it returns a
new number to its caller.

## Runtime

Runtime not re-probed: no registered tool reaches either function, so the play CLI has no
surface to drive them. Source-verified from the definitions and the complete caller search.

## Conclusion

The prior report's concern that the projection carried no machine-readable advisory label is
resolved for the wrapper: `cohortSurvivorProjection` now returns `advisoryOnly: true`. The
remaining dead export is informational only (G-4 in [findings-and-fixes.md](findings-and-fixes.md)).
