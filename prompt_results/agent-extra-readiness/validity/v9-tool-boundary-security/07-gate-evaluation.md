# Stage 07: Gate evaluation — does V9 fail closed on defects?

Audit lens: the V9 evidence record is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`evaluateSecurity` (`:511-522`) fails on `declaredToolsOnly:false`, any forbidden capability or any exposed secret ([S]). `ValidityGateId` includes V9, and `missing()` (`:533-535`) fails a missing V9 section closed ([S]).

## What is broken or missing for an AI agent

Verification is read-only over the evidence object: a stub-sourced `pass:true` record produced `V9.pass:true` in the probe ([R], `probe.json`), and `ValidityVerifiers` has no V9 recompute hook ([S]). `dist/release.json` carries no V9 evidence ([A]).

## How to fix it

Add a V9 verifier that recomputes boundary and secret scan, and require it in `validityReleaseReport` for publication (as V1/V3 already do) ([S]).

## Evidence

Stub V9 probe: `V9.pass:true` ([R]); verifier type read ([S]).

## Design references

- `lat.md/validity.md#Independent verifiers` (43-47) — gates recompute, not trust booleans.
- `lat.md/design-decisions.md#Gameability resistance` (59-65) — stub evidence must not pass V9.
- `lat.md/public-api.md#Tool envelopes` (17-23) — declared tool boundary.
- `lat.md/validity-evidence.md#Capabilities and disclosure` (21-25) — probes, scan, parity.
- `README.md`.
