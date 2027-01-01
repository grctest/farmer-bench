# Stage 02 — Band inventory

## What the docs promise

`DRIVER_BANDS` should cover every `LIFECYCLE_DRIVERS` id 1:1, with no extra or duplicate ids. Every shipped band is `basis: 'provisional-interim'`.

## What the code does

`src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` contains 24 entries. A probe over the live exports found:

```
drivers 25 bands 24
missingBands [ "protected_cultivation_year" ]
extraBands []
```

All 24 bands carry `basis: 'provisional-interim'`, matching the documented calibration status (`lat.md/validity.md#Calibration and performance`). There are no duplicate band ids and no extra band ids.

## Verdict

**Broken.** The 1:1 contract is violated by exactly one missing band: `protected_cultivation_year`. Because the missing band makes `assertDriverBandCoverage()` throw, this is not a cosmetic count drift — it prevents the band evaluator and the nightly driver harness from evaluating any driver.

## Fix

Add a provisional band for `protected_cultivation_year` in `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` (or, if the intent is truly non-banded, remove it from `LIFECYCLE_DRIVERS` and document the exception). Then rerun `bun /tmp/fbprobes/lifecycle2.ts` and `bun test tests/unit/runner/noop-control-band.test.ts`.
