# Stage 3 — Registry report

Building the report from claims must produce a release verdict consumed by a decision.

## What works

`buildCalibrationReport` (`calibration-registry.ts:175-220`) returns `{status, publishable, blockers, summary, ...}`; its live caller `calibrationReleaseGate` (`:226-262`) converts that into `ok/status/blockers`. `buildCalibrationRelease` passes `acceptProvisional` from argv (`:1081-1083`) and includes `catalogGate.ok` in the combined verdict (`:1143`).

## What is broken or missing for an AI agent

`acceptProvisional` can flip a low-confidence-only report to `provisional-accepted` (`:242-252`); this is gated by `hardBlockers.length === 0`, so it cannot override missing-source/estimate/out-of-band blockers.

## How to fix it

No defect. Document that `--accept-provisional` is an operator-only override and keep it out of agent-facing tool surfaces.

## Evidence

[source-verified] `calibration-registry.ts:175-262`; `calibration-report.ts:1080-1083,1142-1150`. [runtime-probed] catalog status `blocked`.
