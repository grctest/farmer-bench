# Survivor projection (`survivorsAfterDays`)

Covers `lat.md/livestock.md#Herds` (committed-artifact) against source (source-verified).

## Shape

`survivorsAfterDays(species, head, days)` (`src/farmbench/engine/calibrated-livestock.ts:158`)
validates non-negative head/days, reads the species' calibrated daily mortality baseline and
returns `head × (1 − rate)^days`. It is a closed-form answer to "how many would survive N
days", not an event.

## Reachability

It is re-exported through the livestock barrel as `cohortSurvivorProjection`
(`src/farmbench/engine/livestock.ts:5`) but has no live tick caller. The live mortality
authority is `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts`) called from
`advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts`), which settles integer head
loss and mortality debt against the herd and ledger.

## Observed outcome

Asserting "many survivors" from this helper changes nothing in the farm. A run that ignored
it has the same state hash as one that did not.

## Growth curve is separate

The 126-day layer growth curve (`weightAtAgeKg`, `SPECIES_GROWTH_CURVES`) is the calibrated
growth authority; the survivor projection never overwrites it.
