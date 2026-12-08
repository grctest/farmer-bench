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

## Enhancement pass

Re-verified against current source (read-only; no bash, no tests, no dispatcher):

- `FSA_DEADLINE_BASIS_DAY = 30` and `fsaElectionDeadlineFor` now live in
  `engine/calibrated-finance.ts:323-337`; `programs.ts:123` still sets
  `FSA_ENROLMENT_DEADLINE_DAY` from it and `programs.ts:187` still rewrites a
  window-day election to day 30. `FSA_AUTHORITATIVE_DEADLINE_DAY`
  (programs.ts:122) has no consumer.
- `apply_grant` accepts through `fsaElectionDeadlineFor(day)` (registry/programs.ts:728-731)
  and forces `FSA_ENROLMENT_DEADLINE_DAY` as the eligibility basis inside the
  window (781); the deadline scan now publishes both `fsa:election` and
  `fsa:election_basis` rows (observe-alerts.ts:882,898).
- `fsaPlantedAcresForCrop` still falls back to base acres (programs.ts:1161-1164)
  and `acreageSpotCheck` still uses planted acres as the denominator
  (1699-1701); the readout preview still hardcodes `tolerancePct: 5`
  (fsa.ts:120) while settlement uses the constant (programs.ts:1541).
- New: `close_program_documents` accepts caller `requiredDocuments`/`documents`
  for a known programme and writes a closure marker the payment gate accepts
  (registry/programs.ts:1304-1414; programs.ts:802-815; postFsaArcPlc:1560).
- New: the FSA payment limit is applied per crop inside `plcPaymentCents`/
  `arcPaymentCents` (programs.ts:371-420) with no per-year aggregate in
  `postFsaArcPlc` (1502-1670).

Not re-verified: any runtime filing/payment/spot-check/NAV outcome, second-cycle
repeatability, and year-boundary keys - runtime not re-probed.

Queries/reads: `programs.ts` 100-479, 760-899, 990-1199, 1470-1723;
`calibrated-finance.ts` 250-369; `fsa.ts` 1-170; `registry/programs.ts` 130-249,
250-429, 690-929, 1210-1436; `registry/finance.ts` 1540-1659, 1690-1819;
`observe.ts` 1320-1389; `observe-alerts.ts` 860-919; grep
`FSA_...|acreageSpotCheck|fsaPlantedAcresForCrop|...` over `src/farmbench`.

Evidence classes this pass: source-verified for every disposition;
committed-artifact 0; runtime-probed 0; historical 0.
