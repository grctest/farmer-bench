# Stage 4 - After view

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `observationDelta` returns the full `Observation` when `previous === null` or
  the year/day changed (observe.ts:4726-4732), so a phase that crosses midnight
  gets a complete view rather than a delta against yesterday.
- Within the same day it returns an `ObservationDelta` carrying
  `yearIndex`, `day`, `phase`, `date`, `fromTick`, `toTick` and only the changed
  pieces (observe.ts:4778-4805).
- The dispatcher selects delta mode per call and stores the projected view
  (after observability) as the next baseline (dispatcher-transcript.ts:91-98),
  so deltas are computed on the same projection the agent saw.
- No state is mutated by building either view: `buildObservation` is pure and
  `observationDelta` reads only.

## What is broken or missing

- The "same day/phase" requirement is enforced only for the *day*: two calls in
  different phases of the same day still delta, which is intended (`fromTick`/
  `toTick` record the span) but means an agent can receive a delta spanning a
  phase boundary without being told a phase advanced beyond the `phase` field.
- If the session's observability level changes mid-day, the previous projected view is from another level and the delta compares views from different fidelities.

## Fix

- Include `fromPhase` in the delta header and reset the baseline when the observability level changes.
