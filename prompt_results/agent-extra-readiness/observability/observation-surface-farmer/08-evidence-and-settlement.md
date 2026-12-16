# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- A fixed-seed observation can be produced every phase and is deterministic:
  `buildObservation` reads state and options only, and canonical hashing covers
  whatever is persisted.
- The observation walks a `settlementBasis` that separates persisted settlement
  ids from advisory projections and forecasts, and throws if a projection id
  collides with a persisted deadline (observe.ts:4303-4328, 4689-4698).
- An automated walk-the-observation assertion exists in tests per lat.md
  ("A walk-the-observation test asserts every forecast/projection-shaped number
  sits under an advisory label", `lat.md/tools.md#Observations`), giving a
  committed guard for basis honesty.

## What is broken or missing

- No committed probe asserts slice completeness against `FarmState` (stage 2), and none asserts that every readiness reason names an accepted chore id (stage 3).
- The observation has no "all actionable slices present" flag, so evidence is a manual diff.

## Fix

- Extend the walk-the-observation test to assert (a) every due readiness reason maps to a `CARE_TASKS` id and (b) every enabled domain has a capability row; both are small, deterministic unit checks.
