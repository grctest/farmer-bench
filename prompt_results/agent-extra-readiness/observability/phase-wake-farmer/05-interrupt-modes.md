# Stage 5 - Interrupt modes

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `parseSleepRequest` normalizes any non-`none` interrupt value to `critical`
  and defaults to `critical` (phase-controller.ts:53-57), so the closed set is
  exactly `critical | none`.
- `interrupt: 'none'` never wakes (zone-observation.ts:98) and `advanceSleepDays`
  guards both wake checks with `request.interrupt === 'critical'`
  (phase-advance.ts:292-294, 333-336).
- Single-phase sleeps are unchanged: wake <= 1 returns null from the parser, so
  no wake-alert consultation happens; the clock tool preview also only computes
  the preview for multi-day requests (clock.ts:70-80).
- Bankruptcy is a separate wake reason checked before each step
  (phase-advance.ts:310-318).

## What is broken or missing

- `wake_in_days` is capped at 30 and further clamped by the attempt horizon
  (`clampSleepToHorizon`), but the parser does not know the horizon; the clamp
  is applied later, and the agent is not told the effective value in the preview.
- The interrupt normalization silently accepts a typo (`interuppt: 'warning'` ->
  `critical`) instead of rejecting it, because any non-`none` value becomes
  `critical`.

## Fix

- Reject unknown interrupt values with `VALIDATION_ERROR`, and report the
  horizon-clamped effective sleep in the preview.
