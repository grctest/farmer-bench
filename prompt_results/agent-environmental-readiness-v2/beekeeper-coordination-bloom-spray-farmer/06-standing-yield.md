# Stage 6 - Standing and yield

## What works (source-verified)

- `beekeeperFallout({hivesAdjacent, bloomSpray, coordinated})` returns a 12-point standing hit and 25% fee dock when a bloom spray hits adjacent hives without coordination; `beekeeperHit` is folded into the apiary's community standing (`bees.ts` lines 1244-1250, 1721-1724).
- `beeHazardYieldFactor` is applied at harvest (`crop-completion-harvest.ts` line 276): a bloom insecticide spray while colonies forage costs 12% of yield.
- `nearestSensitiveNeighbour` targets the exposed neighbour for complaints.
- Standing then moves market terms through `communityTermsMultiplier`.

## Gaps for an agent

- `beeHazardYieldFactor` is a flat boolean (0.88 vs 1): it does not scale with colony count, product toxicity, drift exposure or distance, so "critically, is it passed live colonies" is only half-answered - the caller derives `coloniesForaging` from live colonies (`state.apiary.some(...)`), but the factor itself collapses it to a boolean (Medium - the prompt's caveat).
- The fee dock share is computed but the sale path's use of it is not visible in the readout (Low).

## Fix

Make `beeHazardYieldFactor` a function of foraging colony count, product mode/toxicity and exposure, e.g. `1 - k * min(1, foragingColonies / population) * toxicity * exposure`, and publish the input in the harvest explain block.
