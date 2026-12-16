# Stage 2 - Gates

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `hostAgritourism` gates (`diversified-enterprises.ts:507-566`), `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism` (1103), `src/farmbench/engine/non-crop-insurance.ts#decodeNonCropPolicy` (452), `#COINSURANCE_REQUIRED_PCT` (58).

## What works

- Out-of-season events are refused with `OUT_OF_SEASON` from the offering window against the clock.
- Headcount is bounded per offering and per day, and total owner hours per day are capped; exceeding either returns `CAPACITY_EXCEEDED` with the booked amounts.
- Above 20 heads the call requires an active non-crop policy with `sumInsured >= heads × per-head liability`; the check decodes persisted policy records from `programsState.applications` and checks the renewal day - a caller cannot attest coverage. Missing cover returns `INSURANCE_REQUIRED` with `enroll_non_crop_policy`.
- Records are capped, and labour cash is checked before hosting.

## What is broken

No gate defect: every gate is state-derived and refuses before mutation.

## Fix

None.
