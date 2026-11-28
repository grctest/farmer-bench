# Stage 03: Boundary measurement — does it detect an undeclared tool?

Audit lens: the V9 evidence record is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`measureToolBoundary` (`capabilities.ts:206-219`) computes sorted `undeclared` and `missing` sets; `capabilityEnforcementReport` (`:230-263`) uses it whenever both lists are supplied and defaults to the legacy boolean otherwise ([S]). Probe: measured report with an undeclared tool and a leaked secret → `{declaredToolsOnly:false, exposedSecrets:['sk-live-123'], pass:false}` ([R]).

## What is broken or missing for an AI agent

The legacy boolean path remains: `capabilityEnforcementReport({declaredToolsOnly:true})` → `pass:true` ([R]). Its only non-test caller is `aggregatePreflightChecks:168-170`, which itself has no production caller ([S]). So the stub can still be constructed by any caller that omits the lists ([S]).

## How to fix it

Remove the legacy boolean branch from `capabilityEnforcementReport` and require both lists (fail closed when absent) ([S]).

## Evidence

Probe: measured vs stub reports ([R]); caller grep for `aggregatePreflightChecks` ([S]).

## Design references

- `lat.md/validity.md#Independent verifiers` (43-47) — gates recompute, not trust booleans.
- `lat.md/design-decisions.md#Gameability resistance` (59-65) — stub evidence must not pass V9.
- `lat.md/public-api.md#Tool envelopes` (17-23) — declared tool boundary.
- `lat.md/validity-evidence.md#Capabilities and disclosure` (21-25) — probes, scan, parity.
- `README.md`.
