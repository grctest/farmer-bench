# Verification - calibration waiver scope

## What was verified

- `deviationReviewFor` exact-matches band id and source id, enforces the observation range and checks expiry against `asOf` (`src/farmbench/validity/calibration.ts:1584-1608`).
- `calibrationAcceptanceGate` blocks missing/incompatible observations and unreviewed out-of-band deviations (`calibration.ts:1414-1450`).
- `scripts/calibration-report.ts` calls `evaluateCalibrationBands` and `calibrationAcceptanceGate`, and exits 1 when `release.ok` is false (`calibration-report.ts:1306-1310`, `1351-1359`, `1442-1447`).
- V8 consumes only `{id, withinBand, waived}` and passes `waived: true` without scope checks (`src/farmbench/validity/gates.ts:906-927`).
- The default review date is the constant `2026-11-14` (`calibration.ts:1567`), used by `calibrationAcceptanceGate` and `calibrationEvidence`.
- `sourceVersion` is compared to `CALIBRATION_REVIEW_SOURCE_VERSION` and is optional per review (`calibration.ts:1569`, `1587-1592`).

## What was not verified

- No runtime season or calibration sweep: dispatcher probe not authorized; runtime "not re-probed".
- No `bun test`/release chain/model provider/lat CLI, per the shared brief.
- Whether operator evidence today would change any band disposition.

## Evidence queries used

- `grep "calibrationAcceptanceGate|evaluateCalibrationBands|deviationReviewFor|CALIBRATION_DEVIATION_REVIEWS|CALIBRATION_BANDS"` over `*.ts`.
- Reads: `src/farmbench/validity/calibration.ts`, `src/farmbench/validity/gates.ts`, `src/farmbench/validity/publish-gate.ts`, `src/farmbench/validity/evidence.ts`, `scripts/calibration-report.ts`, `scripts/release.ts`, `lat.md/validity.md`.

## Evidence summary

| Claim | Evidence class |
|---|---|
| Range/expiry scope checks exist | source-verified (`calibration.ts:1593-1607`) |
| Version check is global and optional | source-verified (`calibration.ts:1569`, `1587-1592`) |
| Expiry uses pinned date by default | source-verified (`calibration.ts:1567`, `1412`, `1581`) |
| V8 trusts `waived` booleans | source-verified (`gates.ts:906-927`) |
| Script path blocks on a bad waiver | source-verified (`calibration-report.ts:1442-1447`) |
| Season produces scoped-waiver evidence | not verified |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days - not re-probed.

## Enhancement pass

Re-derived every material claim from current source with read/grep only (no bash, no runtime).

Re-verified:
- V8 trusts `waived`: `src/farmbench/validity/gates.ts:906-927`; no calibration verifier in `production-verifiers.ts:98-113`; `publish-gate.ts:62-80`.
- Review scope predicate: `src/farmbench/validity/calibration.ts:1578-1611` (band/source exact match `:1585-1586`, optional version `:1587-1592`, optional range `:1593-1604`, expiry `:1605-1607`).
- Pinned review date and its default consumers: `calibration.ts:1567, 1412, 1581, 1660, 1682, 1689`.
- Acceptance gate and script exit path: `calibration.ts:1409-1462`; `scripts/calibration-report.ts:1306-1310, 1351-1359, 1442-1447`.
- Band evaluation: `calibration.ts:1291-1363`; `CALIBRATION_BANDS` at `:397-1231`.

Queries used: `deviationReviewFor|CALIBRATION_REVIEW_AS_OF|CALIBRATION_REVIEW_SOURCE_VERSION`, `calibrationAcceptanceGate|evaluateCalibrationBands`, `evaluateCalibration|waived`, `assertSameAdapterEntry`-style caller checks for the verifier set (read of `production-verifiers.ts`).

Corrected: none. Superseded: F-04-04 duplicates F-04-01's root cause and fix.

Could not re-verify: current band dispositions at HEAD (release command not authorized); runtime not re-probed.

Evidence classes: source-verified 6 (F-04-01..06); committed-artifact 0; runtime-probed 0; historical 0.
