# Stage 08: Evidence and settlement — is V9 cosmetic?

Audit lens: the V9 evidence record is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

Observable effects on the script paths: measured secret scan flags real leaks ([R]), boundary measurement flags undeclared tools ([R]), and self-check prints a measured capabilities record ([R]). These can change `harnessPass` via `capabilities.pass` ([S]).

## What is broken or missing for an AI agent

At the **gate** seam V9 trusts evidence ([R]); seed-disclosure/parity helpers are unreachable ([S]); and the declared allowlist is self-referential ([S]). A stub record can pass V9 in a caller that bypasses the scripts ([R]).

## How to fix it

Recompute V9 in the gate, wire disclosure/parity into publication, commit a tool allowlist, and persist V9 evidence in the release artifact ([S]).

## Evidence

Probe + artifact/caller evidence ([R]/[A]/[S]).

## Design references

- `lat.md/validity.md#Independent verifiers` (43-47) — gates recompute, not trust booleans.
- `lat.md/design-decisions.md#Gameability resistance` (59-65) — stub evidence must not pass V9.
- `lat.md/public-api.md#Tool envelopes` (17-23) — declared tool boundary.
- `lat.md/validity-evidence.md#Capabilities and disclosure` (21-25) — probes, scan, parity.
- `README.md`.
