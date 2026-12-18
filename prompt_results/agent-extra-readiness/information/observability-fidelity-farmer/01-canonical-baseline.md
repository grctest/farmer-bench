# Stage 1 — Canonical baseline

Question: for a fixed `--seed 1`, capture canonical state before any fidelity transformation is applied, and confirm the fidelity level cannot change it.

## What works

- **Opening state is built with rules/physics only.** `src/farmbench/engine/facade.ts#createRun` (lines 146–227) resolves the run config, calls `buildStartingState`, `applyRunConfigToState`, `publishWeatherSeed`, `assertStateInvariants` and `finalizeRun`. `applyRunConfigToState` (`src/farmbench/engine/run-config.ts#applyRunConfigToState`, lines 405–468) changes only cash, ledger, land parcel values, `climate.enabledExtremePack` and stores the config; it never branches on `config.observability`. A `full` vs `missing` run with the same seed and difficulty therefore starts from the same `FarmState`.
- **The observability override is explicitly discarded from the state config.** `mergeRunConfig` (`facade.ts` lines 231–252) destructures `observability: _observability` out of the caller's override and does not re-add it. The only live level source for a session is `resolveRunConfig` (`run-config.ts` lines 214–237) via `session.run.state.runConfig?.observability` (`src/farmbench/runner/dispatcher.ts` lines 502–505).
- **The observability module cannot touch canonical state structurally.** `src/farmbench/runner/observability.ts` imports only `canonicalHash` and `Observation`-family *types* from `engine/observe.ts` (lines 6–14) — no `FarmState`, no engine mutation API. `applyObservability(level='full')` returns the exact input object (line 190).
- **Documented guarantee matches:** `README.md` line 14 and `lat.md/providers.md#Fidelity and perturbation` line 59 — observability changes what the agent sees, never the rules.

## What is broken or missing

- Nothing at this stage. (A separate evidence inconsistency — `runScenario` reporting `observability: 'full'` when `observabilityLevel: 'missing'` — is recorded in stage 8.)
- No runtime probe was run, so the byte-identical claim rests on the static caller chain above rather than an executed `--seed 1` hash comparison.

## Evidence

- `src/farmbench/engine/facade.ts#createRun` lines 146–227; `#mergeRunConfig` lines 231–252.
- `src/farmbench/engine/run-config.ts#applyRunConfigToState` lines 405–468; `#resolveRunConfig` lines 214–237.
- `src/farmbench/runner/observability.ts` imports lines 1–14; `#applyObservability` line 190.
- `lat.md/state-model.md#Core and extensions`, `lat.md/simulation.md#Farm state and invariants`.

## Fix

None required for this stage.
