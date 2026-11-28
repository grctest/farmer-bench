# Stage 5 — Agreement check

A disagreement between the two verdicts must be surfaced, not ignored.

## What works

`buildCalibrationRelease.ok` requires `catalogGate.ok && ... && acceptanceGate.ok && evidence.rejected.length === 0` (`calibration-report.ts:1142-1150`); blockers from both paths are concatenated into `blockers` (`:1106-1141`) and the combined `status`/`reason` report them (`:1151-1168`).

## What is broken or missing for an AI agent

[runtime-probed] both paths blocked and the combined result was `ok:false, status:"blocked", blockerCount:560` — agreement is enforced by AND, so a weaker path cannot win.

## How to fix it

Report a per-path status separately in the output (already present as `report.status` and `acceptanceGate.status`); consider a named `agreement` boolean for machine consumers.

## Evidence

[source-verified] `calibration-report.ts:1106-1168`. [runtime-probed] canonical report.
