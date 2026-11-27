# Stage 2 — Prompt view

This stage checks `applyObservability` at the prompt boundary: does it change only the rendered prompt view, and is the level the agent is told about the level actually applied?

## Live caller chain

- `src/farmbench/providers/prompt.ts#buildDayPrompt:206-233` resolves `options.observability ?? session.observability ?? 'full'` and calls `applyObservability(cachedObservation(...), {level, seed: session.run.seed})`.
- The transformed `Observation` is serialized at `prompt.ts:263-265` (`displayAreaFields` + `JSON.stringify`) and embedded as the `Observation:` line at `prompt.ts:293`.
- `src/farmbench/runner/perturbation.ts#applyPromptPerturbation:202-236` is then applied at `prompt.ts:295` for interface profiles; it never sees farm numbers.
- `src/farmbench/runner/dispatcher.ts#createSession:439-442` seeds `session.observability` from `run.state.runConfig?.observability` or `parseObservabilityLevel(options.observability)`.

`// @lat: [[providers#Fidelity and perturbation]]` sits directly above `applyObservability` at `src/farmbench/runner/observability.ts:167`.

## What each level does to the view

| Level | Implementation | Observed effect (probe §5/§8) |
|---|---|---|
| `full` | `observability.ts:177` returns input unchanged | `soilWaterMm 140`, `healthPct 100`, no `observability` metadata |
| `noisy` | `transformFields:85-104` (water ±8%, temp ±1 °C, GDD ±3%), `transformHerds:107-137` (health ±3, feed ±5%), `ambiguousAlerts:150-165` | `soilWaterMm 148.57`, `healthPct 97.2`; synthetic alert injected at tick 3 |
| `delayed` | `observability.ts:198-221` drops current-day notices, postings/events, expiring alerts | (code path verified; no current-day records in the seed-1 opening observation) |
| `missing` | `withoutRecord:139-147` + branch `224-254` | field 0 removed; note claims "use history tools to recover retained records" |

`observability.ts#observationKey:74-82` includes level, date, phase and tick, and `unitDraw:59-63` hashes that key, so the transform is deterministic and seed-addressed. Probe §8 confirmed `noisyDeterministic=true`, `stateUnchanged=true`, `obsUnchanged=true`.

## What works

- `applyObservability` is a pure copy: no state object is passed to it, and the input observation JSON is unchanged after the call (probe §8).
- The agent is told the active level: `promptMentionsObservability=true` and the rendered prompt contains `"noisy"` (probe §9), via the `observability` metadata object the transform adds at `observability.ts:188-194/214-220/247-253`.

## What is broken or misleading

- The `missing` level cannot be selected through `createRun` (`unknown observability level: missing`, probe §1) even though CLI help and `OBSERVABILITY_LEVELS` advertise it; the CLI path only "works" by stamping a provenance label while leaving `state.runConfig.observability` undefined (probe §2). See F3.
- The `missing` note at `observability.ts:251` points to history tools, but the same projection is applied to every read tool (Stage 4), so recovery is only partial: `fields` 20→17, `records` 20→18, while `fieldHistory` 20→20 survives. See F5.
- The noisy `observability.notes` tell the agent to "confirm with a scouting visit before irreversible actions", but there is no tool that returns an explicitly unprojected canonical value (Stage 5/F6).

## Fix direction

Make the level set single-sourced (`full|noisy|delayed|missing`) across catalog, state union, invariant and CLI; add a `get_canonical_observation` read tool (or a `canonical:true` argument) that bypasses projection; and only then keep the recovery note.
