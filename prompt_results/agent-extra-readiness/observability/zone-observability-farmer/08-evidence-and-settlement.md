# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- Everything is deterministic state: `buildZoneAlerts` is pure, `paginate` is pure, and both are callable from a fixed-seed run.
- A probe can page a synthetic large zone set and compare the union of pages with the full `total`, and it can run a legacy state to check empty slices.
- Unit-level pagination tests exist in the test tree per `lat.md/spatial-realism`/`engine-support` references, and the parallel-rollup tests guard the adjacent spatial cache.

## What is broken or missing

- No committed probe walks cursors across a *large* zone set and asserts set equality; no probe asserts legacy byte-identity.
- The mutable-offset hazard (stage 5) is not covered anywhere.

## Fix

- Add unit tests: (a) 63 rows paged by 25 yields 25/25/13 with all ids exactly once; (b) limit 100 is refused with `BATCH_TOO_LARGE`; (c) a legacy state yields `zoneBriefingAlerts === []`; (d) document or test the mutation-between-pages behaviour.
