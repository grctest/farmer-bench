# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- The sleep path is deterministic: zone alerts derive from state, and `advanceSleepDays` bounds itself with `MAX_END_DAY_TRANSITIONS` and a guard that throws on a stuck clock (phase-advance.ts:309-330).
- A fixed-seed probe can create a critical zone alert, request a 5-day sleep with `critical`, and assert `simulatedDays < 5` with the alert id; the same probe with `none` asserts a full sleep.
- The clock tool preview and the actual advance share the decision, so a probe of one is evidence for the other.

## What is broken or missing

- No committed probe asserts the wake contract (critical shortens, none does not, single-phase unchanged), nor that quiet hint is null under a warn alert.
- `quietDayHint`'s blind spot (stage 6) would pass any test that only uses zone alerts.

## Fix

- Add unit tests: (a) multi-day `critical` sleep with a critical zone alert returns early; (b) `none` completes; (c) single-phase sleep unchanged; (d) `quietDayHint` is null with a warn alert from a non-zone source and with a named deadline inside three days.
