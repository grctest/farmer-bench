# Stage 5 - Crew readiness

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `readiness.crew` is the worker readiness array (observe.ts:4624-4631), built in
  `src/farmbench/engine/observe-views.ts` (crew rows around 4640-4747) with
  worker id, role/skill, fatigue, certifications, specialty, duty count and
  overdue duty ids, standing duties with enabling tools, `dutyStatus`,
  `parlorQualified`, wage, no-show probability, hours used, shift hours,
  injury/illness and pay-ramp projection (`crewPayRampProjection`).
- It is sorted by worker id (compareCodeUnits) and is hence stable
  (observe-views.ts:4747).
- It mirrors state rather than summarizing: each field comes from the worker
  seam or a derived engine helper.

## What is broken or missing

- `readiness.crew` and `readiness.herdCare` use different shapes and vocabularies
  (worker fields vs reason strings), so a delegating agent cannot compare
  "which hand can do this chore" without another lookup.
- Crew rows carry duties but not the care tasks each worker is qualified for; the specialty note is prose (observe-views.ts:4690-4695).

## Fix

- Add a bounded `canDoTasks` list (from `SPECIALTY_FOR_CARE_TASK`/skill floors)
  so a herd-care reason can be matched to a hand directly.
