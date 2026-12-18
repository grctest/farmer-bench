# Stage 6 - Standing and yield

Evidence: source-verified unless labelled. No runtime probe was run.

## What works

- `beekeeperFallout({hivesAdjacent, bloomSpray, coordinated})`
  (`src/farmbench/engine/apiary-quality.ts` lines 1047-1078) returns a 12-point
  standing hit and a 25% fee dock when a bloom spray hits adjacent hives without
  coordination.
- The drift-tick standing hit is applied to the nearest beekeeper neighbour as
  one complaint per 12 points (`src/farmbench/engine/bees.ts` lines 1952-1981 via
  `recordNeighbourComplaint`, `src/farmbench/engine/community.ts` lines 788-852),
  which also mirrors reputation. Standing then moves spray pricing
  (`pricedSprayStandingMultiplier`, `src/farmbench/tools/work-order-planning.ts`
  lines 546-564, applied in `src/farmbench/engine/crop-operations.ts` lines
  943-944) and community terms.
- The contract path applies the fee dock to settlement
  (`bees.ts` lines 1761-1765, 1783-1787, 1858-1859) and records the fee factor on
  the settled contract.
- `beeHazardYieldFactor` is applied at harvest
  (`src/farmbench/engine/crop-completion-harvest.ts` lines 1229-1236), and
  `nearestSensitiveNeighbour` (`community.ts` lines 1148-1166) targets the
  exposed neighbour (beekeeper, water, sensitive crop, town) for complaints.

## What is broken

- **The yield factor is still a flat boolean.**
  `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` (lines 2078-2084)
  returns `0.88` or `1`; toxicity, colony count, exposure and a coordinating
  notice are ignored. A coordinated spray loses the same 12% as an uncoordinated
  one (Medium M1, still present).
- **The "live colony" filter excludes uncontracted hives.** In
  `harvestBeeHazardFactor` (`crop-completion-harvest.ts` lines 265-274), when any
  pollination contract is active only contracted colonies count as foraging, so a
  farm with many other live colonies can be treated as having none.
- **Fallout is charged per colony, not per pass.** `standingHit` is documented as
  per spray pass (`apiary-quality.ts` lines 1047-1050) but is summed inside the
  colony loop (`bees.ts` lines 1232-1240), so N exposed hives dock 12N standing.
  `bloomSpray` also falls back to `inNectarSeason` (days 60-240), so a spray on a
  non-blooming field counts as a bloom spray (Medium N3).
- **No cause marker or exposure readout.** A colony killed by drift has no
  `deathCause` (Low L2), and the harvest explain block shows only
  `beeHazardLoss: true` (`crop-completion-harvest.ts` line 1533;
  `src/farmbench/engine/harvest.ts` lines 167-168), with no factor or inputs.
- **Honey grade does not see the poisoning.** `honeyGradeFromHiveState`
  (`apiary-quality.ts` lines 743-761) uses residue/smoke/moisture/purity/health,
  but the apiary honey harvest grade (`registry-apiary-harvest.ts` lines 261-268)
  does not use health, and drift poisoning never sets
  `chemicalResidueViolation` (only forced mite treatment does,
  `registry-livestock-bees-actions.ts` lines 699-742). So poisoning lowers honey
  quantity, not honey grade or sale residue state.

## Fix

Grade `beeHazardYieldFactor` by foraging share, toxicity, exposure and notice,
stamp its inputs, and fix the colony filter to `population > 0`; compute fallout
once per spray pass/day and gate it on the sprayed field's actual stage; stamp a
colony `deathCause`; publish the exposure row; and either wire spray poisoning
into the honey residue/grade path or state explicitly that it only reduces
quantity.

## Verdict

**The standing and fee legs settle for real; the yield leg is live but
under-modelled.** The 12-point/25% fallout is consequential, while the
bee-hazard yield factor remains a placeholder-shaped boolean.
