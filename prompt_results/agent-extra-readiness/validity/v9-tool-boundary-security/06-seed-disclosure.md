# Stage 06: Seed disclosure — commitment and parity helpers

Audit lens: the V9 evidence record is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`assertSeedDisclosure` (`disclosure.ts:38-60`) verifies a commitment via `verifySeasonSeed` and scans each artifact with the real seed list ([S]/[R]: leak probe threw). `promptParityGate` (`:89-103`) now requires `compared>0` and returns `pass:false` for empty input ([R]). `production-verifiers.ts:37-58` recomputes the season seed commitment for V1 ([S]).

## What is broken or missing for an AI agent

`assertSeedDisclosure` and `promptParityGate` have no production caller (tests/barrels only) ([S]: caller grep). `production-verifiers.ts:58` calls `verifySeasonSeed` directly but never scans public artifacts for the seed value ([S]).

## How to fix it

Invoke both helpers in `evaluatePublicationGate` (or `runCollection`) when a season seed/commitment and transcripts are supplied, and fail closed when disclosure evidence is absent ([S]).

## Evidence

Caller grep ([S]); leak probe and empty-parity probe ([R], `probe.json`).

## Design references

- `lat.md/validity.md#Independent verifiers` (43-47) — gates recompute, not trust booleans.
- `lat.md/design-decisions.md#Gameability resistance` (59-65) — stub evidence must not pass V9.
- `lat.md/public-api.md#Tool envelopes` (17-23) — declared tool boundary.
- `lat.md/validity-evidence.md#Capabilities and disclosure` (21-25) — probes, scan, parity.
- `README.md`.
