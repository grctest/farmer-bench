# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: golden canary and reference year; runtime-probed: none.

## What works

- The golden canary (`tests/golden/canary-hashes.ts`) and the reference year
  (`docs/reference/scripted-year-baseline.json`) are committed artifacts that
  fail loudly on any ordering change that alters state (committed-artifact).
- Settlement consequences are observable: an order dispatched on a stale gate
  still posts fuel/wear through `postWorkOrderCosts` (scheduler/index.ts:2131)
  and updates coverage, so the effect is not notice-only.

## What is broken or missing

- Neither artifact attributes drift to ordering. The canary is a no-op run (no
  fields worked), where trafficability rarely flips mid-tick; the reference year
  reports NAV/profit, not "was an order dispatched on a stale trafficable".
- There is no published "ordering contract" test for any producer/consumer pair,
  so the guarantee rests on the tuple and prose.

## Fix

- Add per-pair ordering assertions (or at least for agronomy->scheduler) to the
  unit suite, and record the dispatched-vs-settled trafficability in scripted
  run diagnostics so the reference year can prove the ordering it relies on.
