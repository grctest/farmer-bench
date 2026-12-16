# Stage 6 - Waiver probe

## Probe A - out-of-range review (source-verified trace)

Attach a review whose `observedMin/Max` does not contain the observed value:
`deviationReviewFor` skips it at calibration.ts:1616-1624, `calibrationAcceptanceGate`
sees `?.decision !== 'accept'` and records `unreviewed out-of-band deviation`,
so the band is not green. Pass.

## Probe B - wrong sourceVersion

A review stamped `sourceVersion: 'packet-v2'` is skipped at
calibration.ts:1613. Same blocker. Pass.

## Probe C - expired review

`expiresOn: '2026-01-01'` with default `asOf` (today 2026-12-16) is skipped at
calibration.ts:1625. Pass. With a caller-supplied `asOf = '2025-12-01'` the same
review would be accepted - a caller can defeat expiry.

## Probe D - forged V8 waiver (the actual seam)

The publication gate does not use `deviationReviewFor`. It reads
`waived` straight from the evidence file:
`parseCalibrationEvidence` copies `waived: true` (evidence.ts:588-592), and
`evaluateCalibration` accepts it (gates.ts:984-989). So a hand-authored V8
section with `{id: 'waterlogging-onset', withinBand: false, waived: true}`
passes V8 with no review at all, expired or otherwise.

## Verdict

Scope enforcement holds inside calibration.ts; the publication gate bypasses
it.
