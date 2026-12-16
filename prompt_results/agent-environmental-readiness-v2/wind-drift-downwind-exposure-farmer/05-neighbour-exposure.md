# Stage 5 - Neighbour exposure

## What works (source-verified)

- `src/farmbench/engine/community.ts#driftComplaintRisk` is continuous in wind
  and distance: proximity falls as `1/(1 + d^2)`, the wind factor is capped at
  1.5, and sensitivity multiplies - not a binary gate.
- `applySprayDriftComplaints` computes each exposed neighbour's deposition from
  real geometry (`sourceM` from the field, `targetM` from distance and bearing),
  applies a floor, and rolls a seeded `uniform` on the `weather` stream; a
  same-day spray guard halves the odds (`sprayGuardCoverFactor`).
- `DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM` (1.5 km) bounds adjacency, and only
  downwind, exposed neighbours are charged (`lat.md/community-welfare.md#Community standing`).

## Gaps for an agent

- The exposure roll and the deposition value are not returned to the agent; only
  the resulting complaint is. An agent cannot learn how close it was.
- Beekeepers are a separate exposure path (`bees.ts`) with its own notice; the
  two are not aggregated in one exposure readout (Low).

## Verdict

**Exposed, reachable and functional**: downwind distance and direction really
drive exposure.
