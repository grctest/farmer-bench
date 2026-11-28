# Stage 7 — Publication attempt

Trying to publish with a missing verifier through the public tool surface must withhold the artifact.

## What works

`cli.ts:212-235` routes `farmbench validity` and `farmbench publish` to `evaluatePublicationGate`; a refusal writes `publish refused: <reason>` to stderr, prints the decision JSON, and returns exit code 2 for `publish` (1 for `validity`). No artifact is emitted; even the success path reports `emitted:false` (dry-run CLI).

## What is broken or missing for an AI agent

[runtime-probed] nested evidence → exit 2 with all gates failing; flat evidence without `--season-seed` → exit 2 with `gates failed: V1,V3,V10`. The artifact is withheld in both cases.

## How to fix it

Add a positive-path integration test with a real season-seed commitment and archive directory so the `allowed:true` branch is exercised at least once in CI.

## Evidence

[runtime-probed] CLI commands in probe log. [source-verified] `cli.ts:212-235`.
