# Stage 01: Orientation — what must V9 prove?

Audit lens: the V9 evidence record is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`SecurityGateEvidence` (`gates.ts:143-148`) requires `declaredToolsOnly`, `forbiddenCapabilities`, `exposedSecrets`; `evaluateSecurity` (`:511-522`) passes only when all are clean ([S]). `lat.md/validity-evidence.md#Capabilities and disclosure` documents measured tool boundary, real secret values and parity ([S]). Probe: stub evidence `{declaredToolsOnly:true,forbiddenCapabilities:[],exposedSecrets:[]}` passed V9 in `evaluateValidityGates` ([R], `probe.json`).

## What is broken or missing for an AI agent

The gate trusts the evidence object; there is no V9 verifier hook in `ValidityVerifiers` (`:93-101`) to recompute the boundary ([S]). The agent cannot see V9 evidence through observation/tools ([S]).

## How to fix it

Add a V9 verifier that recomputes boundary + secret scan at gate time and expose `get_security_posture` as a read-only tool ([S]).

## Evidence

Stub V9 probe result ([R]); source of `evaluateSecurity`/`ValidityVerifiers` ([S]).

## Design references

- `lat.md/validity.md#Independent verifiers` (43-47) — gates recompute, not trust booleans.
- `lat.md/design-decisions.md#Gameability resistance` (59-65) — stub evidence must not pass V9.
- `lat.md/public-api.md#Tool envelopes` (17-23) — declared tool boundary.
- `lat.md/validity-evidence.md#Capabilities and disclosure` (21-25) — probes, scan, parity.
- `README.md`.
