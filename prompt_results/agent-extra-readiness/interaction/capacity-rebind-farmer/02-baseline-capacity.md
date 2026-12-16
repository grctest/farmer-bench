# Stage 2 - Baseline capacity

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
(capacity.ts:343-408) derives every field from live state:

- crew is `1 + employed hands` from `state.labour.workers` (capacity.ts:348-351,
  389), scaled by the onboarding/clarity factor (capacity.ts:352-371);
- machines are the serviceable fleet - condition > 0, not `outOfService`, not
  laid up for the year, delivered - minus grounded units, and only when the fleet
  is non-empty (capacity.ts:372-394);
- trucks count only serviceable `grain_truck*` units (capacity.ts:381-383,
  398);
- night lights come from installed lighting (capacity.ts:331-336, 400);
- fatigue, slip risk and sleep debt come from the owner wellbeing seam
  (capacity.ts:384-406).

## What is broken or missing

- `base` is spread first, so any field the derivation does not set survives:
  today that is only `overheadReserveHours` (capacity.ts:386, interface at 48-77).
  A caller can therefore pin the reserve, though the live dispatcher passes
  `DEFAULT_CAPACITY_RESOURCES` which has none.
- Crew counts a hired hand as a full slot immediately while `effectiveCrewHoursFactor`
  only discounts hours; the integer slot count rises before the onboarding ramp
  ends.

## Fix

- For the live path, pass no `base` (or delete the `overheadReserveHours`
  passthrough) so every capacity input is state-derived; keep the fallback for
  stateless callers only.
