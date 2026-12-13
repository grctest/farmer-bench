# Stage 1 - Tool exposure

Is the observe tool registered, routed by the dispatcher and callable?

## Contract

`lat.md/providers.md#Fidelity and perturbation`: `applyObservability` applies
partial-observability levels at the prompt boundary; `applyAgentObservability`
projects read-tool data through the same policy. `lat.md/tools.md#Observations`
describes the observation the agent reads.

## What the source shows (verified)

- `get_observation` is defined at `src/farmbench/tools/registry/observe.ts:312-320`
  (`domain: 'observe'`, `phase: '*'`) and is part of `observeToolEntries`,
  spread into the registry at `src/farmbench/tools/registry.ts:134`.
- `applyObservability` live callers: `src/farmbench/providers/prompt.ts:532`
  (prompt boundary) and `src/farmbench/runner/dispatcher-transcript.ts:91`
  (`get_observation` results).
- `applyAgentObservability` live callers:
  `src/farmbench/runner/dispatcher-transcript.ts:72` (every read-only tool
  result except `get_observation`) and `src/farmbench/runner/play.ts:179`
  (play briefing).
- The level comes from the session/run config:
  `src/farmbench/runner/dispatcher.ts:480-483` resolves
  `state.runConfig?.observability ?? 'full'` through
  `parseObservabilityLevel`; `OBSERVABILITY_LEVELS` is
  `full|noisy|delayed|missing` (`src/farmbench/runner/observability.ts:19-27`).
- Scenario runs use the three-level subset: `runScenario` maps a `missing`
  run-config level to `full` (`src/farmbench/runner/scenario-library.ts:789-792`).

## Verdict

**Exposed and routed.** No finding in this stage.
