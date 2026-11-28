# 5. Cache honesty — cached and projected views respect the bound

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/runner-internals.md#Observation and result caching` — the observation cache is a `WeakMap` keyed by state identity plus a full options key; `lat.md/providers.md#Fidelity and perturbation` — canonical state is never mutated by read projections.

## Evidence

- **source-verified** — `src/farmbench/engine/observe.ts:639,674-687` caches one view per state identity with FIFO eviction at `OBSERVATION_CACHE_LIMIT = 16`; the options key covers seed, yesterday flag, NAV, rounds and full transcript entries.
- **source-verified** — `src/farmbench/runner/observability.ts#applyObservability:185` and `#applyAgentObservability:340` project read data at the dispatcher boundary (`dispatcher-transcript.ts:70-78`) without touching canonical state.
- **source-verified** — bounding happens *after* projection on the same returned object (`dispatcher.ts:884-890`), so a cached full view cannot bypass `boundToolResultData`.

## What works

A cached observation is the same object handed to the bounder; caching does not reintroduce untruncated bytes into the agent-visible path.

## What is broken / missing

No cache-honesty defect. The only residual risk is the estimator defect in stage 2, which lets an oversized value skip the bounder entirely.

## Fix

None for this stage.
