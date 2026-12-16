# Stage 1 - Tool exposure

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Fidelity is applied at the boundary, not inside handlers:
  - `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`
    applies `applyObservability` to `get_observation` results and
    `applyAgentObservability` to other read-only tools
    (dispatcher-transcript.ts:63-98);
  - `src/farmbench/providers/session.ts#runProviderDay` applies the view at the
    prompt boundary (see `lat.md/providers.md#Fidelity and perturbation`).
- The level comes from run settings/run config
  (`src/farmbench/settings.ts#resolveRunSettings`, default `full`; scenario
  config accepts `full|noisy|delayed`), never from a tool argument.
- All four levels are declared in `src/farmbench/runner/observability.ts#OBSERVABILITY_LEVELS`
  (`lat.md/providers.md#Fidelity and perturbation`).

## What is broken or missing

- The level is not echoed in every tool envelope, so an agent reading a `get_*` result cannot tell whether it was projected (the observation carries `observability` metadata, generic read data does not).
- The `missing` level is reachable in the provider session but not through scenario configuration (documented three-level subset).

## Fix

- Stamp `observabilityLevel` on envelope metadata for every projected read, and document the scenario subset vs. session set in the tool schema.
