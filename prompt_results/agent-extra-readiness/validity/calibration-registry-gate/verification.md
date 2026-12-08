# Verification

## What was verified

- Both calibration release paths exist: registry (`calibrationReleaseGate`/`buildCalibrationReport`) and band acceptance (`calibrationAcceptanceGate`).
- The release workflow runs `calibration:report` and then `validity:gates --baseline committed` before golden (`scripts/release.ts:129-157`), and `release-check.ts` enforces the baseline flag (`scripts/release-check.ts:84-99`).
- The combined release is a conjunction; neither path can publish while the other rejects inside `buildCalibrationRelease` (`scripts/calibration-report.ts:1351-1359`).
- Empty-input fail-open in both helpers, and the provisional/`acceptProvisional` inversion, were shown by source arithmetic.

## What was not verified

- No runtime execution (bash prohibited; audit brief forbids bun test, the check chain, a model provider and the lat CLI). All verdicts are `source-verified`; no `runtime-probed` claim.
- A concrete `--seed 1` dispatcher probe of the calibration release was not run. Calibration is catalog-level and seed-independent, so a season seed would not change the result.
- Whether the current band set is red at HEAD was not executed; `lat.md/validity.md:33-37` documents three open blockers (committed-artifact/design-doc evidence).

## Searches performed (rg-equivalent via grep tool)

- `calibrationReleaseGate|buildCalibrationReport|CalibrationClaim` over `src/farmbench` → callers are the script and tests.
- `buildCalibrationRelease|runCalibrationReport|calibration-report|calibrationAcceptanceGate` over the repo → release wiring and tests.
- `report.publishable|release.report` in `scripts/calibration-report.ts` → the report is printed; its `publishable` flag is not consumed.

## Evidence summary

- source-verified: 7 findings (CAL-01..07).
- committed-artifact: 0.
- runtime-probed: 0.
- historical: 0.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days (audit brief). Committed baseline artifact is seed 1. Runtime: **not re-probed**.

## Enhancement pass

Every material claim was re-derived from current source with read/grep only (no bash, no runtime).

Re-verified:
- Empty claims fail open: `src/farmbench/engine/calibration-registry.ts:205-219` and `:230-238`.
- `acceptProvisional` is unreachable for `status 'provisional'`: `calibration-registry.ts:205-214, 231-252`.
- Band check uses the claim's embedded band: `calibration-registry.ts:142-153`.
- Empty band results pass: `src/farmbench/validity/calibration.ts:1409-1462`.
- Combined release conjunction and status: `scripts/calibration-report.ts:1285-1310, 1350-1378`.
- Claim collectors and the `'unknown'` source default: `scripts/calibration-report.ts:312-420` (default at `:333`).
- No calibration release state in the observation: `src/farmbench/engine/observe.ts:2931` (only unrelated `calibrationDebitPct` at `:2963` and the forecast-calibration enabling tool at `:613`).

Corrected: CAL-03 now records that `publishable` can disagree with the combined release in both directions (`--accept-provisional` gives `release.ok true` with `report.publishable false`).

New: NEW-01 - the `missing-source` blocker is unreachable for catalog claims because the collector substitutes `'unknown'` (`scripts/calibration-report.ts:333` vs `calibration-registry.ts:122-134`).

Could not re-verify: the current band verdicts at HEAD (would require the release command, not authorized); runtime not re-probed.

Evidence classes: source-verified 8 (CAL-01..07, NEW-01); committed-artifact 0; runtime-probed 0; historical 0.
