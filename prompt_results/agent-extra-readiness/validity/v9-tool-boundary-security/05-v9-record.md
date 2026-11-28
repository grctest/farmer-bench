# Stage 05: V9 record — measured or stub-sourced?

Audit lens: the V9 evidence record is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`runSelfCheck:280-295` builds the printed `capabilities` record from the **measured** `evidence.v9` (declaredToolsOnly/forbidden/exposedSecrets/pass derived from it) ([S]). Probe: `capabilities:{declaredToolsOnly:true,forbiddenCapabilities:[],exposedSecrets:[],pass:true}` with `release.v9` also measured ([R], `selfcheck.json`). The old stub-construction seam is closed.

## What is broken or missing for an AI agent

`release.publishable` is still false in self-check because V1-V5/V8 are missing ([R]) — the V9 record is correct but cannot by itself publish ([S]). The gate still trusts the evidence object rather than recomputing it (stage 7) ([S]).

## How to fix it

Keep the measured derivation and add a gate-time verifier that recomputes V9 from the live registry and supplied secrets ([S]).

## Evidence

`selfcheck.json` capabilities + release.v9 fields ([R]); `runSelfCheck:286-295` source ([S]).

## Design references

- `lat.md/validity.md#Independent verifiers` (43-47) — gates recompute, not trust booleans.
- `lat.md/design-decisions.md#Gameability resistance` (59-65) — stub evidence must not pass V9.
- `lat.md/public-api.md#Tool envelopes` (17-23) — declared tool boundary.
- `lat.md/validity-evidence.md#Capabilities and disclosure` (21-25) — probes, scan, parity.
- `README.md`.
