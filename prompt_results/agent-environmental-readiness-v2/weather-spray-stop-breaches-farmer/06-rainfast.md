# Stage 6 — Rainfast

Question: does post-spray rain revoke efficacy and force rework?

## What works

- **source-verified** `src/farmbench/engine/application-constraints.ts#rainfastMet`
  (`:292-299`) is `hoursSinceRain >= requiredHours`, and `checkApplicationLabel` refuses a
  booking when the label's rainfast window has not elapsed (`:538`, `:1493`).
- **source-verified** the label table carries per-product `rainfastHours` (2–6 hours;
  `:702-758`) and `get_crop_protection_label` publishes it.
- **source-verified** in the zone/whole-field gate, `RAINFAST` is in
  `STRICT_BLOCKING_LABEL_REASONS` (`src/farmbench/tools/work-order-label-checks.ts:265-276`),
  and the default policy resolves strict when unset (`:311-322`), so rainfast is a hard block
  by default (N12).

## Gaps

- **source-verified** `rainfastMet` is a pre-application gate only: nothing checks rain
  *after* the application. A pass sprayed just before a storm keeps full efficacy (F2).
- **source-verified** `src/farmbench/engine/crop-interventions.ts#sprayRainWashoffFactor`
  (`:304-322`) computes a post-spray wash-off fraction, and `sprayCoverageEfficacy` accepts a
  `washoffFactor` (`:235-251`), but no caller supplies it
  (`src/farmbench/engine/crop-operations.ts:1081-1087`). There is no wash-off haircut and no
  rework order from a post-spray rain event.
- **source-verified** the pre-application dry-hour input is a synthetic `0` or `48`
  (`src/farmbench/tools/work-order-label-checks.ts:104`, `:357`), and observation uses a
  hard-coded 24 (`src/farmbench/engine/observe.ts:386-401`), not real hours since rain (N11).
- **source-verified** the documented standard priced-warning mode is not reachable; with no
  `labelPolicy` configured the policy is strict (`src/farmbench/tools/work-order-label-checks.ts:311-322`;
  N12).

## Fix

- Record the application clock on the field's spray record and, at the next rain settlement,
  apply `sprayRainWashoffFactor` to efficacy (or raise a `SPRAY_WASHOFF` rework alert) when
  rain falls inside the label's rainfast window.
- Persist the last-rain tick and compute real dry hours.
- Decide one label-policy default and make the description match it.

## Evidence labels

**source-verified** = read in this checkout; **runtime-probed** = none (static audit).
