# Stage 1 - Acreage tolerance

Program path: `file_acreage_report` / `apply_grant` (arc_plc) -> day-215
`postFsaArcPlc` spot check.

Design intent: [[lat.md/information-programs.md#Programs]] says acreage reports
are keyed by `acreageReportKey`, spot-checked by `acreageSpotCheck` against
`FSA_ACREAGE_SPOT_TOLERANCE_PCT`, and conflicts with planted evidence withhold
payment.

## Source verification

- `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5`
  ([[src/farmbench/engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT]], programs.ts:896).
- `acreageSpotCheck`
  ([[src/farmbench/engine/programs.ts#acreageSpotCheck]], programs.ts:1721-1769):
  rejects non-positive filed acres, compares `|filed - planted| / planted`
  against the tolerance, and returns `FILED_EXCEEDS_PLANTED` when filed is
  higher, `PLANTED_ACRES_MISMATCH` when lower or when planted is zero.
- Settlement consults it before paying:
  [[src/farmbench/engine/programs.ts#postFsaArcPlc]] (programs.ts:1560-1587)
  withholds the ARC/PLC payment and emits one `ACREAGE_SPOT_CHECK_FAILED`
  notice per crop-year (`FSA_SPOT_CHECK_CODE`, programs.ts:286).
- The readout [[src/farmbench/engine/fsa.ts#fsaPaymentReadout]] publishes the
  same check as `verification` (fsa.ts:115-151) and returns
  `ACREAGE_SPOT_CHECK_FAILED` from `get_fsa_payment` (registry/finance.ts:1744-1786).

## State effect (source-derived)

A filed report far above the parcel's real planted acres fails the check;
`postFsaArcPlc` posts no `cash`/`gov_payments` entry and writes no
`fsa_paid:<year>:<crop>` marker. The file itself is not rolled back - the report
stays on `programsState.applications` - but it cannot settle.

## Residual issues (Low)

1. Rounding slack: `variancePct` is rounded to 2 decimals before the `<=`
   comparison (programs.ts:1746-1748), so an actual variance just above 5%
   (e.g. 5.004%) can round to 5 and pass.
2. Duplicated tolerance literal: the readout passes `tolerancePct: 5` directly
   (fsa.ts:120) instead of importing `FSA_ACREAGE_SPOT_TOLERANCE_PCT`, so a
   future change to the constant would desynchronise the readout from
   settlement.

## Verdict

Effective at payment. The inflated filing does not become cash. Runtime not
re-probed.
