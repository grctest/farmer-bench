# Verification

## Fixed evidence setup

- Seed 42, current ruleset, "standard diversified farm", 365 days.
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`, no
  check chain, no model provider).

## Verified (source-verified)

- `FSA_ENROLMENT_DEADLINE_DAY = 30`, `FSA_ACREAGE_REPORT_DEADLINE_DAY = 137`,
  `FSA_PAYMENT_DAY = 215` (programs.ts:123-127); signup window 259–345
  (calibrated-finance.ts:289-298).
- `apply_grant` accepts through 345 inside the window and 30 otherwise
  (registry/programs.ts:728-748), while forcing `enrolledDay = 30` for
  eligibility inside the window (lines 777-785).
- `fsaElectionDayFor` rewrites a window-day election to day 30 (programs.ts:187).
- `acreageSpotCheck` tolerance = 5% (programs.ts:899); preview hardcodes 5
  (fsa.ts:120).
- `fsaPlantedAcresForCrop` falls back to base acres (programs.ts:1161-1164).
- `fsaDocumentClosureReady` gates payment (programs.ts:1560; fsa.ts:99).
- Stacking normalizes ARC/PLC and checks symmetric conflicts
  (programs.ts:54-115).
- `postFsaArcPlc` posts once per crop/year (programs.ts:1503-1504) and runs on
  Day 215 (line 1485).

## Not verified

- Runtime filing, payment, spot-check and NAV behavior.
- Seeded profit, second-cycle repeatability, year-boundary keys.
- Whether the day-215 settlement is reached in a full 365-day run.

## Search queries used

- `FSA_ENROLMENT_DEADLINE_DAY|FSA_ACREAGE_REPORT_DEADLINE_DAY|FSA_PAYMENT_DAY|fsaSignupOpen|FSA_CALIBRATED_RULES|fsaElectionDayFor`
- `export (function|const) (acreageReportKey|parseAcreageReportKey|filedAcreageFor|fsaPlantedAcresForCrop|acreageSpotCheck|fsaPaymentReadout|...|FSA_ACREAGE_SPOT_TOLERANCE_PCT)`
- `fsaSignupOpen|enrolledDay|deadline|FSA_ENROLMENT|signupWindowOpen|apply_grant` (scoped to tools/registry/programs.ts)

## Evidence summary

- source-verified: all findings.
- committed-artifact: 0 used.
- runtime-probed: 0.
- historical: dated prompt leads only.
