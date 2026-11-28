# Stage 4 — Fairness evidence shape

The fairness record must enumerate knobs with exact pinned values.

## What works

`FairnessModelEvidence` is a typed record (`:45-58`) and V1 compares every field against the first model (`:287-300`), including all five run knobs. `[runtime-probed]` all-null knobs → `runKnobsPinned=false`, gate fail; fully pinned + verifier → V1 pass; pinned without verifier → fail.

## What is broken or missing for an AI agent

The public CLI consumes a flat input shape; the collector emits nested `v1`. Passing the collected fairness section to `publish` drops it entirely (all gates "required evidence was not supplied").

## How to fix it

Normalize nested evidence in `publish-gate.ts#evidenceFromInput` (see F-01-01) so a collected fairness section actually reaches `evaluateFairness`.

## Evidence

[runtime-probed] publish probes; harness null/pinned knobs. [source-verified] `gates.ts:45-58,278-339`; `publish-gate.ts:77-85`.
