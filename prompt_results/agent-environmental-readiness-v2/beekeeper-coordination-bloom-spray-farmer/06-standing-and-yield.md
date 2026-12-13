# Stage 6 - Standing and yield: fallout, bee hazard, nearest neighbour

Verdict: **PARTIAL**.

## Evidence

- `beekeeperFallout` (`apiary-quality.ts` 1009-1026) returns `standingHit: 12`
  and `feeDockShare: 0.25` for adjacent hives + bloom spray + no coordination.
- In the tick, `beekeeperHit` becomes `max(1, round(hit / 12))` complaints
  against the nearest beekeeper neighbour via `recordNeighbourComplaint`
  (`bees.ts` 1929-1943), which deducts 12 standing points (default delta,
  `community.ts` 650-678) and mirrors it into the reputation graph. So the hit
  is real **when a beekeeper neighbour exists** (`catalog/data/community/neighbours.json`
  31 includes one).
- The apiary buyer standing itself is not docked by fallout; only delivered
  contracts and residue history move it (`apiary-quality.ts` 497-549).
- `beeHazardYieldFactor` (`crop-quality.ts` 2040-2047) is a flat 0.88 when the
  crop was sprayed at bloom and `coloniesForaging`. The harvest caller
  (`crop-completion-harvest.ts` 1084-1099) derives `coloniesForaging` from
  live apiary entries: `state.apiary.some(population > 0 && (no active
  contract colony set || colony is contracted))`. So live colony state is
  passed - as a boolean, not counts - and the factor prices the **crop's**
  yield, not bee survival.
- `nearestSensitiveNeighbour` (`community.ts` 945-963) is distance-filtered and sorted deterministically.

## What is broken for an agent

1. The flat 0.88 is the only bee-hazard yield factor; it is insensitive to
   hive count, colony health, distance or coordination, and it never protects
   the bees - the colony itself still takes drift damage. See F36-02.
2. The fallout's standing hit lands on a neighbour's standing, not the
   apiary buyer standing the agent sees in `get_apiary_quality`; the agent can
   miss the consequence.
3. If the run has no beekeeper neighbour, `beekeeperHit` produces a notice only
   (`bees.ts` 1929-1943, 1978-1993); no standing changes anywhere.

## Fix

- Scale `beeHazardYieldFactor` by effective hive coverage/health and by
  `coordinated`, and publish the applied factor in the harvest response
  (F36-02).
- Mirror neighbour standing changes into the apiary readout or notices.
