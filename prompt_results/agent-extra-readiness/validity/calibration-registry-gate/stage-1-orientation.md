# Stage 1 — Orientation

Does the agent see both release paths and their inputs?

## Design intent

- `lat.md/engine-support.md#Rules and calibration` says `CalibrationBand` registers claims so a published band can be checked against a measurement rather than trusted as prose (`lat.md/engine-support.md:57`).
- `lat.md/validity.md#Calibration and performance` describes per-domain bands, `calibrationAcceptanceGate` turning band dispositions into a publish decision, scoped deviation waivers, and the machine-readable blockers (`lat.md/validity.md:19-37`).

## Trace

- Registry path inputs: `CalibrationClaim[]` from `collectCalibrationClaims` + `collectSourceRegisterClaims` (`scripts/calibration-report.ts:1285-1289`).
- Band path inputs: `CALIBRATION_BANDS` + `buildDefaultCalibrationObservations` (`scripts/calibration-report.ts:1306-1310`).
- The docs name both, but do not state that they are independent and never joined.
- Agent-facing observation (`src/farmbench/engine/tools/../engine/observe.ts:2931`) exposes farm state, not calibration release status. Calibration is an operator/release concern, so this is arguably by design, not an in-season blocker.

## Gate

Exposed: **partial**. Both paths are documented and callable from the release script; neither is exposed to the in-season agent.
Evidence class: source-verified.
