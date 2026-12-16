# Stage 5 - Agreement check

## Is a disagreement surfaced or ignored?

**Source-verified: ANDed, but not diffed.**

`buildCalibrationRelease.ok` (calibration-report.ts:1351-1359) requires:

- `catalogGate.ok` (registry verdict),
- `sourceCoverage.missing.length === 0`,
- `sourceBandCoverage` clean,
- `provisionalGap.untagged.length === 0`,
- `acceptanceGate.ok` (band verdict),
- `evidence.rejected.length === 0`.

So if either verdict rejects, `ok` is false. There is no explicit
"registry says X, bands say Y" comparison; disagreement appears only as
`ok: false` with a combined blocker list. `status` is set to the registry
status when `ok`, else `'blocked'` (1362).

## Granularity gap

The registry report is per-claim; the band report is per-band. Nothing joins
them by id. A claim marked `verified` while its matching band is
`missing-observation` is not flagged as a contradiction - the band simply adds a
blocker. Conversely a band in `pass` cannot rescue a claim marked `estimate`.

## What an operator sees

`blockers` (first 50) mixes strings from both paths: `calibration deviation
rejected: <band>`, `source-register missing`, `provisional register missing`,
and the registry blocker ids.
