# Stage 1 - Orientation

Does the agent see both release paths and their inputs?

## The two paths

1. **Registry path** - `src/farmbench/engine/calibration-registry.ts`:
   - `CalibrationClaim` (`:14-37`) records a catalog value's provenance: id, source, confidence, unit, edition, url, range, test id, optional `band`, optional `measuredDeviationPct`, reviewer.
   - `buildCalibrationReport(claims)` (`:175-224`) summarises and classifies (`verified`/`provisional`/`blocked`) and sets `publishable`.
   - `calibrationReleaseGate(claims, options)` (`:226-262`) turns the report into `{ok, status, blockers, reason}`; `acceptProvisional` can override low-confidence blockers.
   - Claims are collected by `scripts/calibration-report.ts#collectCalibrationClaims` (`:312-394`, catalog JSON provenance) and `#collectSourceRegisterClaims` (`:396-420`, `SOURCE_REGISTER`).

2. **Band path** - `src/farmbench/validity/calibration.ts`:
   - 68 `CALIBRATION_BANDS` (`:397-1230`) with min/max/tolerancePct.
   - `evaluateCalibrationBands` (`:1357-1363`) against observations.
   - `calibrationAcceptanceGate` (`:1409-1470`) with scoped deviation reviews (`deviationReviewFor`, `:1578-1616`).

Both are invoked by `scripts/calibration-report.ts#buildCalibrationRelease` (`:1286-1310`), and `ok` ANDs them (`:1351-1361`).

## What works

- `lat.md/engine-support.md#Rules and calibration` (`:51-57`) describes the registry as registering claims so a band can be checked against a measurement, and `lat.md/validity.md#Calibration and performance` describes the band gate.
- Both paths are exported, tested and called by the same script.

## What is broken or missing for an agent

1. **Not discoverable in-game.** `buildObservation` (`src/farmbench/engine/observe.ts:3336`) carries no calibration status, and `farmbench --help` (`src/farmbench/cli.ts:20-67`) has no calibration command. The only entry is `bun run calibration:report`.
2. **Not exposed through the public API.** `ops-validity` exports only blocker helpers (`src/farmbench/public/ops-validity.ts:17-27`), not `CalibrationClaim`, `calibrationReleaseGate` or `buildCalibrationReport`.
3. **Two different `CalibrationBand` types with the same name** (`engine/calibration-registry.ts:7-13` and `validity/calibration.ts:243-257`), which invites confusion about which band a claim refers to.

## How to fix

- Export a read-only `calibrationReleaseStatus()` from `ops-validity` and add `farmbench calibration report`.
- Rename the registry band type (`ClaimBand`) or make it reference the validity band id.

## Evidence class

Source-verified. Runtime not re-probed.
