# Stage 7 — Action and settlement

**Verdict: PASS.** Observability is a read-boundary projection only. No mutation, guard, tick system or settlement helper reads the level, so the same action settles against the same canonical state under all four levels.

## What the docs promise

- `lat.md/providers.md#Fidelity and perturbation`: "Observability and perturbation change what the model sees, never canonical state."
- `lat.md/tools.md#Dispatcher sessions`: a handler returns a replacement state that the dispatcher commits after validation; read-only results are projected through the session observability level.
- `lat.md/simulation.md#Determinism`: every stochastic path is seed-addressed; the observability transform uses its own hash keys rather than the simulation RNG streams.

## What the code does

- `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` calls `invokeToolCore` first (line 1047). `invokeToolCore` runs the guards, the handler and `session.run = nextRun` (line 1695) before returning. Only afterwards does `observationWithSessionContext` run (line 1048) and `boundToolResultData` size the result (line 1054). The projection receives `result.data`, not `session.run.state`.
- `ToolSession.observability` is assigned once in `createSession` and is read in exactly two places: `src/farmbench/providers/prompt.ts#buildDayPrompt` (line 513) and `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (lines 73, 92). It is not part of any guard, capacity computation or settlement helper.
- `src/farmbench/engine/run-config.ts#resolveRunConfig` writes `observability` into `RunConfigState`, but no engine system reads `runConfig.observability`: a grep over `src/farmbench/engine` finds only the run-config writer and `engine/state/invariants-advanced-systems.ts#assertRunConfig`. Settlement reads persisted farm state, not the run-config label.
- `src/farmbench/engine/observe.ts#buildObservation` reads the already-settled state; it is called by the prompt and by `get_observation`, never by a state transition. `lat.md/architecture.md#Module layers` notes the engine denylist includes `observe` for exactly this reason.
- The two transform modules (`runner/observability.ts`) are pure: they copy inputs and return new objects; `applyAgentObservability`'s only side effect is accumulating an `omitted` counter in its local context.
- The noise and omission draws use `canonicalHash` over string keys, not `src/farmbench/core/rng.ts#uniform`, so they cannot perturb a seeded simulation stream even if called mid-run.

**Live-caller chain (settlement):** `invokeTool` → `invokeToolDispatch` → `invokeToolCore` → `tool.invoke` → handler returns `{state, code, data}` → dispatcher validates/commits `nextRun` → `observationWithSessionContext` projects `data` only.

## Caveat (not a defect)

The fidelity changes the agent's information, and therefore its future decisions; two agents under different levels can legitimately reach different terminal states. That is the intended causal path. What this stage verifies is narrower: the projection itself never alters a call's admission, its state replacement or its settlement. The provenance problems in FB-05 and FB-06 concern labels attached to results, not the settled state.

## What works

- State and settlement are structurally isolated from the fidelity level.
- Full fidelity is byte-identical to raw observation, so even the view is unchanged at the default.
