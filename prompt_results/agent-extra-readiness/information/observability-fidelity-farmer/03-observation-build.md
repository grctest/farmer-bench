# Stage 3 — Observation build

Is `buildObservation` derived from canonical state with fidelity applied only at presentation?

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts`, aggregation in `src/farmbench/engine/observe-views.ts`) reads an already-settled `FarmState` and emits `Observation`; architecture doc confirms the engine denylist includes `observe`, so state transitions cannot import the observation layer (`lat.md/architecture.md#Module layers`). **[source-verified]**
- Fidelity is applied *after* build in two independent presentation sites: prompt (`src/farmbench/providers/prompt.ts:373-390`) and read tool result (`src/farmbench/runner/dispatcher-transcript.ts:88`). Neither mutates `state`. **[source-verified]**
- `get_observation` handler returns `buildObservation(state, ...)` unchanged with only `rumours` added (`src/farmbench/tools/registry/observe.ts:306-323`); projection happens later in the dispatcher. **[source-verified]**

## What is broken / missing

- `OBSERVATION_BODY_CACHE` (`src/farmbench/providers/prompt.ts:421-431`) is keyed by `observability:perturbation:transcript-lengths`, not by fidelity-specific noise seed content; since noise is derived from `run.seed` it is deterministic, so no cross-fidelity collision occurs in practice. **[source-verified]**

## Fix

None required for canonical isolation; optionally include `level` explicitly in the cache key for clarity.
