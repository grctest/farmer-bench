# Stage 2 - Baseline view

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

The baseline `Observation` (returned by `src/farmbench/engine/observe.ts#buildObservation`, observe.ts:4330-4711) contains every field the delta reconciles:

- counts: `workOrderCount` (4380), `noticeCount` (4381), `noticesDropped`/`actionableNotices` when nonzero (4383-4384);
- finance: `finance.cashCents`, `debtCents`, `operatingLineCents`, `navCents` (4390-4401);
- record lists: `fields`, `herds`, `workOrders`, `alerts`, `notices`, `deadlines` (4402-4469, 4678-4688);
- activity: `postings`, `events` (4706-4710).

`cachedObservation` caches by state identity plus an option key that includes NAV, rounds and the full transcript entries (`lat.md/runner-internals.md#Observation and result caching`), so a baseline captured before an action cannot be silently reused after it.

## What is broken or missing

- `noticeCount` is the merged total while `notices` is the capped slice (observe-views.ts:6015-6017, MAX_OBSERVED_NOTICES at observe-views.ts:30) - the baseline is already asymmetric, which the delta inherits (stage 5).
- `navCents` is optional in the finance block; the delta then has nothing to compare (stage 6).

## Fix

- Ensure `finance.navCents` is always populated in the baseline (the builder falls back to `terminalNavCents`, observe.ts:4397-4399), so the delta can always report it.
