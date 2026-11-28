# Stage 7 — Publication attempt

Publishing incomplete fairness evidence through the public tool surface must be withheld.

## What works

`farmbench publish` (`cli.ts:212-235`) returns exit 2 and prints `publish refused: gates failed: V1,…`. No artifact is emitted. `[runtime-probed]` both nested and flat incomplete evidence were refused.

## What is broken or missing for an AI agent

No positive-path probe could be run without hand-authoring a season-seed commitment and archive inputs; the `allowed:true` branch remains unexercised in this audit.

## How to fix it

Add an integration test with a real `commitSeasonSeed` result and a verified archive directory to cover the allowed branch and the exact refusal reason for a missing V1 section.

## Evidence

[runtime-probed] CLI publish probes. [source-verified] `cli.ts:212-235`; `publish-gate.ts:28-73`.
