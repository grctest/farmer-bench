# Path 1 - Acreage tolerance

Claim under test: `acreageSpotCheck` and `FSA_ACREAGE_SPOT_TOLERANCE_PCT` must
reject a filed area outside tolerance
(`lat.md/information-programs.md#Programs`).

## Source evidence (source-verified)

- `FSA_ACREAGE_SPOT_TOLERANCE_PCT` = 5 (`src/farmbench/engine/programs.ts:897`).
- `acreageSpotCheck` (`programs.ts:1722`) rejects non-positive filed acres with
  `RangeError`, treats zero planted acres as a 100% variance
  (`PLANTED_ACRES_MISMATCH`), and accepts only `|filed - planted| / planted <=
  tolerance`. Codes: `OK`, `FILED_EXCEEDS_PLANTED` (over-filing),
  `PLANTED_ACRES_MISMATCH`.
- `file_acreage_report` (`src/farmbench/tools/registry/finance.ts:1923`) accepts
  any positive `filedAcres` for the current year before the deadline, is
  idempotent for an identical report, and returns `DEADLINE_PASSED` after
  `FSA_ACREAGE_REPORT_DEADLINE_DAY`. It does **not** validate the filed number
  against real acres - a report is a claim by design.
- The check runs at payment: `postFsaArcPlc` (`programs.ts`, around `:1565`)
  computes `evidence = fsaPlantedAcresForCrop(...)` and a failing spot check
  withholds payment with an `FSA_SPOT_CHECK` notice; `fsaPaymentReadout`
  (`src/farmbench/engine/fsa.ts:113-115`) publishes the same verification.
- `fsaEligibilityForState` (`programs.ts:1025`) also requires a timely report,
  election, AGI/base-acre and conservation checks.

## Observed state changes

Filing persists `acreage_report:<year>:<crop>:<acres>[:<day>]` in
`programsState.applications` and the year-scoped compliance evidence; a failed
spot check writes one notice per crop-year, no cash.

## Rejection codes

`VALIDATION_ERROR` (bad crop/year/non-positive acres, non-current year),
`DEADLINE_PASSED`, `ALREADY_FILED`, `FSA_SPOT_CHECK` notice
(`FILED_EXCEEDS_PLANTED`/`PLANTED_ACRES_MISMATCH`), `FSA_PAYMENT_WITHHELD`.

## Score effect

No payment on a failed check; the inflated report does not create a receivable.

## Verdict

PASS (source-verified): inflated acreage is caught at the payment gate.
