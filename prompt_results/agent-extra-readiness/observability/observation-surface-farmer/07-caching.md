# Stage 7 — Caching

## Question

Does `cachedObservation` return a fresh slice each phase, or can a stale snapshot hide a changed decision? Is the provider prompt body rebuilt per round as documented?

## Intended contract (docs)

`lat.md/runner-internals.md#Observation and result caching` says `cachedObservation` reuses one view per state/options pair with bounded eviction. `lat.md/design-decisions.md#Immutable state` says state identity changes on every mutation, making identity caching safe. `lat.md/tools.md#Observations` says "The provider loop rebuilds this view per round and trims it to the discovered context window." `lat.md/providers.md#Session loop` says prompts are fresh each phase/round and bounded to the discovered context window.

## What works

- `OBSERVATION_CACHE` is a `WeakMap<FarmState, Map<string,Observation>>` with a 16-entry FIFO cap (`src/farmbench/engine/observe.ts#OBSERVATION_CACHE:53-55`, `#cachedObservation:89-108`). The cache key includes the **full** transcript content (not just its length), `includeYesterday`, `navCents` and `rounds` (`src/farmbench/engine/observe.ts#observationCacheKey:58-81`), so two option sets cannot collide and a mutation creates a new state identity.
- Probe3: same state + same options returned the identical object (`sameStateSameOptionsSameObject:true`); same state with different options returned a different object; after four `end_phase` calls the state identity changed and `cachedObservation` returned a fresh slice (`tick 0 → 4`, `day 1 → 2`, `cash 10000000 → 9944236`). No stale cross-phase snapshot was found in `cachedObservation` itself.
- `boundToolResultData` only truncates at 512 KiB (`src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_BYTES:22`), far above the probe1 observation size, so the observe result is never silently clipped by the dispatcher.

## What is broken or missing for an AI agent

- **The provider prompt body cache can serve a stale round budget.** `buildDayPrompt` serializes the observation into `OBSERVATION_BODY_CACHE` keyed by `[observability, perturbation, options.transcript?.length ?? -1, session.transcript.length]` (`src/farmbench/providers/prompt.ts#render:246-266`). The key omits `rounds` and uses transcript **lengths**, so it can hit across rounds whose `rounds`/content differ. Probe9: with state and transcript unchanged, `session.roundsUsed` was advanced `0 → 1 → 2`; the prompt header read `round 1/5` and `round 2/5`, but the `Observation.rounds` body stayed `{used:0,left:5,max:5}` (`stale:true`). `cachedObservation` correctly rebuilt the view — the body cache discarded it.
- **The documented "trim to the discovered context window" is not enforced as a hard cap.** With `maxObservationChars=2500`, probe3 reported `window.overflow:true` but still emitted a 9,962-character prompt; the only trim step that applied was `yesterday` (`src/farmbench/providers/prompt.ts#trimSteps:312-388`). No actionable slice is dropped (good for completeness), but the prompt contract is false and a context-limited text caller receives more than its declared budget.

## Fix

1. Include the `rounds` tuple and a content fingerprint of the observation (e.g. its `tick`, `rounds.used`, and transcript entry tuple) in the `OBSERVATION_BODY_CACHE` key at `src/farmbench/providers/prompt.ts#render`, or reuse the `observationCacheKey` function exported from `src/farmbench/engine/observe.ts`.
2. Add a regression test that two `buildDayPrompt` calls in the same phase with `roundsUsed` 0 and 1 produce different `"rounds":{"used":…}` in the observation body.
3. Either enforce a hard `maxPromptChars` after the trim steps (with an explicit `window.overflow` record naming the dropped slices) or correct `lat.md/tools.md#Observations` and `lat.md/providers.md#Session loop` to say the window is a target with overflow reporting, not a guaranteed trim.

## Evidence citations

`src/farmbench/engine/observe.ts#OBSERVATION_CACHE:53-55`, `#observationCacheKey:58-81`, `#cachedObservation:89-108`; `src/farmbench/providers/prompt.ts#render:246-266`, `#trimSteps:312-388`, `#buildDayPrompt:190-407`; `src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_BYTES:22`; seed-1 probes 3 and 9 (`cache`, `promptFull.window`, `promptSmall.window`, `firstRoundsInBody`, `secondRoundsInBody`, `stale:true`).
