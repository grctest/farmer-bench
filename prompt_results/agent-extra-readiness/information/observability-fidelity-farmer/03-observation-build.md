# Stage 3 — Observation build

Question: is `buildObservation` derived from canonical state with fidelity applied only at the presentation layer?

## What works

- `src/farmbench/engine/observe.ts#buildObservation` reads settled `FarmState` and returns an `Observation`; it does not know the observability level (no level parameter), so fidelity cannot enter the build (source-verified).
- The layer boundary is enforced by the architecture rule: engine code may not import the runner, and `observability.ts` lives in `src/farmbench/runner/` (see `src/farmbench/core/layer-table.ts`). The transform can only be applied to the built value.
- `observationWithSessionContext` adds the current-day transcript and then projects for `get_observation` (`dispatcher-transcript.ts` lines 84–98).

## What is broken or missing

- Nothing structural; the presentation-only placement is correct.

## Evidence

- Source-verified: `observe.ts#buildObservation` signature; `layer-table.ts#LAYER_ORDER`.
