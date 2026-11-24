# Stage 1 — Orientation (v4)

## Intended behavior

`lat.md/simulation.md`, `lat.md/tools.md` and `prompts/04-solo-diy-farmer.md` §3.1 require `buildObservation` to give a solo owner enough information — alerts, deadlines, payable wall, capacity — without any crew view, with a `crewHint` that does not mislead.

## Current state

**Works (source-verified, runtime not re-probed).** `src/farmbench/engine/observe.ts#buildObservation:1110` publishes opportunities with labels/requires and deadlines; `src/farmbench/engine/labour-management.ts#crewStrategyHint` produces a strategy-aware, solo-viable hint ("a solo run is viable — hire_worker and delegation are optional", S8 fixed), and `allowExternalLabor` is published. `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:80` reports `crew: 1 + employed`, so a solo farm reads 1 crew (S4 fixed). `src/farmbench/tools/registry/scheduler.ts:222` now spreads `ownerHoursForState(state)` into `get_action_capacity` — **NEW-2 is FIXED**.

**Broken/missing.** NEW-3 (Low, still-open): tool-level `get_observation` (`src/farmbench/tools/registry/observe.ts`) still carries no `rounds` field, though dispatcher envelopes expose `roundsUsed`/`roundsLeft`/`phaseClosing` (`src/farmbench/runner/dispatcher.ts`) and `buildObservation` accepts `options.rounds`. S8 residual: the owner/readiness view's binary hired-hands coverage hint is still coarse.

## Fix

In `src/farmbench/tools/registry/observe.ts#get_observation`, pass a `rounds` option derived from `sessionOperatorTelemetry(session)`. Refine the owner-view labor hint.

## Verdict

Solo orientation is truthful and capacity-correct; the only gap is the round-budget field in the tool-level observation.
