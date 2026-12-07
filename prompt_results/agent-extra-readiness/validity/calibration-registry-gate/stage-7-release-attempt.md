# Stage 7 — Release attempt

Run `scripts/calibration-report.ts#buildCalibrationRelease` under the conflict; does the artifact fail closed?

## Trace

- `buildCalibrationRelease` (`scripts/calibration-report.ts:1260-1379`) assembles claims, the catalog gate, source/band coverage, provisional coverage, band acceptance and deviation evidence.
- `runCalibrationReport` exits `1` when `!release.ok` and `--report-only` is absent (`scripts/calibration-report.ts:1442-1447`).
- Release workflow runs `calibration:report --evidence-out ...` as a required step (`scripts/release.ts:129-139`) and stops on the first nonzero step.
- With a conflicting season (registry passes, one band rejected), `ok` is false because `acceptanceGate.ok` is false and/or `evidence.rejected` is non-empty. No weaker path wins.

## Caveat

Passing `--accept-provisional` can make `catalogGate.ok` true for low-confidence claims, but it does not bypass the band acceptance gate; `ok` still requires `acceptanceGate.ok`. The release workflow does not pass that flag (`scripts/release.ts:129-139`).

## Gate

Effective and settled: the release fails closed on either path. Operator override is scoped to the registry path only.
Evidence class: source-verified; runtime not re-probed.
