# Stage 7 — Profitability-floor probe

An unprofitable reference year must be accepted; publication is a script, not a public tool.

## What works

All three committed attempts have `profitable:false` with negative profit and are accepted by the check when numbers agree (`docs/reference/scripted-year-baseline.json`). The check only fails a `profitable` flag that disagrees with the one-cent floor (`check-reference-year.ts:21,48-63`). Publication runs through `scripts/release.ts#runReleaseWorkflow` (`dryRun:true`, no artifact emitted), not a dispatcher tool.

## What is broken or missing for an AI agent

The current artifact is stale, so the "accepted" case is not observable until an operator regenerates it. No in-run tool exposes the reference verdict.

## How to fix it

Regenerate the artifact and prose (operator action), then add a CI assertion that all three seeds remain unprofitable under the corrected cost model so the "no floor" policy stays explicit.

## Evidence

[committed-artifact] baseline attempts. [source-verified] `release.ts:25-38,122-198`; `check-reference-year.ts:21,48-63`.
