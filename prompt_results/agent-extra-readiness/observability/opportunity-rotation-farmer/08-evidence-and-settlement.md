# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- The relevance-case coverage is enforced in code at module load
  (`assertOpportunityRelevanceCoverage`, profit-opportunities.ts:1033) - a committed guard that a new lever without a case fails.
- A fixed-seed season can observe the feed each phase and diff it against `activeDomains`; both are deterministic state.
- `fullOpportunityReport` (profit-opportunities.ts:759-779) returns every lever with `available` and `personaCritical`, a ready-made audit read.

## What is broken or missing

- No test or artifact asserts that a newly active domain's lever becomes visible within the same seeded run. The coverage guard proves a case exists, not that the lever rotates into the eight.
- The eight-slot cap means a run could activate a domain and never show its lever while the test passes.
- There is no committed pivot-season probe.

## Fix

- Add a fixed-seed scripted probe: record the opportunity ids, buy a herd/pond/bees, advance a phase, and assert the corresponding lever id is available and (after the rotation fix) visible; publish the before/after id lists.
