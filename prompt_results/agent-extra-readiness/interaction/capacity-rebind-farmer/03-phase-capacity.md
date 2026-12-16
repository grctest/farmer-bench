# Stage 3 - Phase capacity

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity`
  (capacity.ts:457-504) validates resources (non-negative integers, fatigue in
  [0.5,1], crew factor in [0,1]) and computes:
  - `crewHours = windowHours × ((crew-1) × workerFactor + fatigue)`;
  - `machineHours = windowHours × machines`;
  - `truckHours = windowHours × trucks`;
  - `fieldHours` from the daylight overlap, or the whole night window with
    lights (capacity.ts:483-503).
- It is called on the live paths: scheduler/index.ts:711 (per tick) and
  runner/dispatcher.ts:427-429 (per tool call).

## What is broken or missing

- The owner's own hours are counted through `fatigue` but the `crew - 1` hands
  are all priced at one factor; a mixed crew of ramped and onboarding hands
  gets one blended factor rather than per-hand hours.
- `overtimeHours` is nonzero only at night; interactive overtime is tracked per
  operator elsewhere, so the phase capacity object cannot be used as a single
  overtime authority.

## Fix

- Document the blended-factor limitation in the phase capacity type, or carry
  per-hand factors so the blended value is auditable.
