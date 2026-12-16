# Calibration waiver scope audit

Lens: a deviation review cannot keep a band green past its scope (band,
source, source version, observed range, expiry).

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Band evaluation | [02-band-evaluation.md](02-band-evaluation.md) |
| 3 Deviation lookup | [03-deviation-lookup.md](03-deviation-lookup.md) |
| 4 Scope validation | [04-scope-validation.md](04-scope-validation.md) |
| 5 Expiry check | [05-expiry-check.md](05-expiry-check.md) |
| 6 Waiver probe | [06-waiver-probe.md](06-waiver-probe.md) |
| 7 Acceptance gate | [07-acceptance-gate.md](07-acceptance-gate.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Scope enforcement in `deviationReviewFor` is real and fail-closed: band id,
source id, source version, inclusive observed range and expiry are all checked,
and a review without range metadata never waives. The seam is that the V8
publication gate never calls it - it trusts a `waived` boolean in the evidence
file - and the expiry comparison is caller-date-dependent and lexicographic.

## Sources read

`lat.md/validity.md#Calibration and performance`; code:
`src/farmbench/validity/calibration.ts` (bands, acceptance gate, reviews,
`deviationReviewFor`, `calibrationEvidence`),
`src/farmbench/validity/gates.ts#evaluateCalibration`,
`src/farmbench/validity/evidence.ts#parseCalibrationEvidence`,
`scripts/calibration-report.ts#buildCalibrationRelease`.
