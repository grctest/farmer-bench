# Stage 02: Declared surface — providerVisibleTools vs exportToolSchemas

Audit lens: the V9 evidence record is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`evidence.ts#collectAutomatedValidityEvidence:136-149` derives `declaredTools` from `providerVisibleTools()` and `exposedTools` from `exportToolSchemas()` and passes both into `capabilityEnforcementReport`, which calls `measureToolBoundary` internally ([S]). Probe: `measureToolBoundary({declared:['a'],exposed:['a','evil']})` → `{declaredToolsOnly:false,undeclared:['evil']}` ([R], `probe.json`).

## What is broken or missing for an AI agent

The declared allowlist is the registry itself, not an independent committed manifest; there is no equivalent of `api-manifest.json` for tools ([S]). A tool added to the registry is automatically 'declared' ([S]).

## How to fix it

Commit a tool allowlist artifact and compare `exportToolSchemas()` against it in the release path; fail on any undeclared schema ([S]).

## Evidence

Probe of `measureToolBoundary` and `capabilityEnforcementReport({declaredTools…,exposedTools…})` ([R]); evidence.ts source ([S]).

## Design references

- `lat.md/validity.md#Independent verifiers` (43-47) — gates recompute, not trust booleans.
- `lat.md/design-decisions.md#Gameability resistance` (59-65) — stub evidence must not pass V9.
- `lat.md/public-api.md#Tool envelopes` (17-23) — declared tool boundary.
- `lat.md/validity-evidence.md#Capabilities and disclosure` (21-25) — probes, scan, parity.
- `README.md`.
