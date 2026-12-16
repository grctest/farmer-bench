# Stage 1 — Orientation

Question: does the agent see operator skill, authority, fatigue and daylight windows before binding orders?

## What works

- **source-verified** `observe-views.ts` publishes per-worker/per-operation qualification:
  `operatorQualified: operatorQualifiedForOperation(...)` at :2095, `parlorQualified` at :4715,
  a per-operation list at :4731, and milking qualification at :5331.
- **source-verified** `tools/registry/scheduler.ts#get_action_capacity` publishes `windowHours`,
  daylight-derived crew hours and owner hours (`ownerHoursForState`), so the daylight budget is
  visible before binding.
- **source-verified** worker records carry `skill`, `fatigue`, `injury`, `illness`,
  `shiftHours`, `certifications`, `role` and `employed`, and the order view carries
  `operatorId`/`machineId`.

## Gaps

- The observation does not publish `daylightHoursForRunDay` or the phase's `fieldHours` as a named daylight window, only folded crew hours.
- It does not say *why* a worker is unqualified (skill vs specialty vs cert vs fatigue).

## Fix

- Publish `daylightHours` and `fieldHours` on the capacity block, and a `disqualifiers: string[]` per worker/operation from the same gate function.
