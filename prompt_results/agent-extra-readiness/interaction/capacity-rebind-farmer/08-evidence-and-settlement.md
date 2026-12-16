# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: reference-year artifact;
runtime-probed: none.

## What works

- Capacity is observable every phase through the observation `capacity` slice
  (observe-views.ts:5304) and through `get_action_capacity`
  (scheduler.ts:193), both state-derived.
- Dispatch changes settle in state and ledger, so a before/after snapshot pair
  is sufficient evidence: the same seed and the same state except the fleet
  yields different `phaseCapacity` values (capacity.ts:457).
- The scripted reference year (`docs/reference/scripted-year-baseline.json`,
  checked by `scripts/check-reference-year.ts`) exercises the public tools and
  would drift if capacity binding regressed.

## What is broken or missing

- No committed artifact isolates the rebind effect (same seed, ± one machine).
  The reference year reports NAV/profit, which mixes many effects.
- The trucks fallback defect (stage 6) means the fleet-to-slot mapping is not
  provably monotone for the out-of-service case.

## Fix

- Add a focused unit test (the one targeted test this audit would keep):
  `capacityResourcesForState` with an owned out-of-service `grain_truck`
  must report `trucks: 0`; with no truck entries it may report the base.
