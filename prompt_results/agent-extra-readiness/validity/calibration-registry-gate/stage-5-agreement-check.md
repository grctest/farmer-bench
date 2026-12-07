# Stage 5 — Agreement check

Compare the two verdicts; is a disagreement surfaced rather than ignored?

## Trace

- `buildCalibrationRelease` computes `catalogGate` (registry) and `acceptanceGate` (bands), then `ok` is the conjunction of `catalogGate.ok`, source coverage, provisional coverage, `acceptanceGate.ok` and `evidence.rejected.length === 0` (`scripts/calibration-report.ts:1351-1359`).
- `status` is `catalogGate.status` only when `ok`, otherwise `blocked` (`scripts/calibration-report.ts:1362`).
- Blockers from both paths are concatenated (`scripts/calibration-report.ts:1315-1350`).

## Assessment

The conjunction is fail-closed: a season cannot publish through one path while the other rejects it inside `buildCalibrationRelease`. But the two paths are never *compared*. They consume disjoint data:

- Registry claims are keyed by catalog JSON path or `source-register:<id>` and validate against the claim's own embedded `band` (`calibration-registry.ts:142-153`).
- Band acceptance is keyed by observation id against `CALIBRATION_BANDS`.

There is no join by `sourceId`/`testId`, so a per-band claim-vs-measurement disagreement is not reported as a disagreement; it only shows up as an overall blocked release. The registry report's own `publishable` flag stays true in that case, which is misleading for any consumer reading `release.report.publishable`. Recorded as CAL-03/CAL-05.

## Gate

Observable: disagreement changes the combined verdict. Not recoverable as a per-band diagnosis.
Evidence class: source-verified.
