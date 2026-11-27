# Stage 1 — Orientation

**Verdict: PASS.** Both release paths and their inputs are documented and discoverable.

**Doc intent.** `lat.md/engine-support.md#Rules and calibration`: `CalibrationBand` registers claims so a published band can be checked against a measurement; `lat.md/validity.md#Calibration and performance`: `calibrationAcceptanceGate` turns band dispositions into a publish decision; `lat.md/scripts-and-tooling.md#Calibration and release`: `buildCalibrationRelease` "collects blockers from rejected deviations, missing source constants, band/exclusion mismatches, untagged provisionals, and the acceptance gate".

**Source-verified.** `scripts/calibration-report.ts:1065-1169` exposes `CombinedCalibrationRelease` with both `report: buildCalibrationReport(claims)` (`:1080`) and `acceptanceGate: calibrationAcceptanceGate(acceptanceResults)` (`:1101`). The CLI entry is `runCalibrationReport` (`:1172+`) via `package.json:37` `calibration:report`. `buildObservation` does not project calibration claims to the agent; these are operator/release artifacts.

**Runtime-probed.** A constructed blocked claim produced `status:'blocked'` from `buildCalibrationReport` — both paths are reachable in-process. No `bun run calibration:report` (bun absent).

**Agent impact.** The agent cannot query either verdict through tools; this audit evaluates the release seam.

**Fix.** See F-05-01/F-05-04.
