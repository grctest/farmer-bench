# Stage 8 — Evidence and settlement

A fixed-seed 365-day year must produce observable evidence that both paths agree.

## What works

The combined report exposes `report`, `acceptance`, `acceptanceGate`, `evidence` and `blockers` (`calibration-report.ts:1045-1062,1151-1168`); `--evidence-out` writes V8 metrics (`:1177-1195`).

## What is broken or missing for an AI agent

No in-run tool or observation projects registry/band agreement, and the script is absent from the release chain. The evidence exists but is not observable during play.

## How to fix it

Wire the combined verdict into V8 evidence and a read-only tool, then include it in the release workflow.

## Evidence

[source-verified] `calibration-report.ts:1045-1195`; `evidence.ts:205-239`; `release.ts:94-119`. [runtime-probed] blocked verdict.
