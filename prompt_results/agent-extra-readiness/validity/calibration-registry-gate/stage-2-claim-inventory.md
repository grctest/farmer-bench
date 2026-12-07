# Stage 2 — Claim inventory

From a fixed-seed run, are registry calibration claims actually collected?

## Trace

- `collectCalibrationClaims` walks every JSON under `src/farmbench/catalog/data`, reads each object's `provenance` block, and emits a claim with id `<relative path>:<json path>` (`scripts/calibration-report.ts:312-393`).
- `collectSourceRegisterClaims` maps every `SOURCE_REGISTER` row to `source-register:<constantId>`, attaching operator-evidence backing when a dataset is pinned (`scripts/calibration-report.ts:396-420`).
- Both lists are concatenated in `buildCalibrationRelease` (`scripts/calibration-report.ts:1285-1289`).
- Claims are catalog-level, not seed-dependent; the 365-day run does not change them. Collection is real and non-empty (the source register has rows for all required constants).

## Gate

Reachable and executed through the release script. No defect.
Evidence class: source-verified.
