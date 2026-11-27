# Stage 1 — Perturbation contract

## Question

Does `applyPromptPerturbation` rewrite only prompt text and leave canonical farm state untouched?

## Intended contract (docs)

`lat.md/providers.md#Fidelity and perturbation` (lines 25–29): observability and perturbation "change what the model sees, never canonical state"; the perturbation profile "rewrites names and field labels while translating calls back." `lat.md/runner-internals.md#Replay timelines and perturbation` (73–77) repeats that perturbation "rewrites only the prompt surface." Source header of `src/farmbench/runner/perturbation.ts:1-8` states profiles "never change the tool registry, farm state or the canonical call semantics."

## What works

- `applyPromptPerturbation` (`perturbation.ts:202-236`) is a pure string transform: for `baseline` it returns the prompt unchanged; for other profiles it optionally rewrites the `Available tools:` line (209–218) and prepends interface-variant text lines (219–235). It takes and returns `string`, with no state parameter and no import of engine/state modules.
- Live caller is exactly the documented one: `src/farmbench/providers/prompt.ts#buildDayPrompt:295` calls it on the assembled `basePrompt`; live chain `runProviderDay` (`src/farmbench/providers/session.ts:313`, call at 487–515) → `buildDayPrompt` → `applyPromptPerturbation`.
- Probe (`probe-roundtrip.ts`): `applyPromptPerturbation(prompt,'renamed')` contains `plant_field_v2` while leaving `Observation: {}` byte-identical; only the `Available tools:` line changed (`plant_field_v2, get_observation_v2, end_phase_v2`).

## What is broken or missing for an AI agent

- The function is correct in isolation but **unreachable from the public `run` CLI**. `src/farmbench/cli/commands/run.ts:110-112,158-159` resolves `--perturbation` and passes it only as `perturbationProfile` provenance; the default `noop_loop` path goes to `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:36-102`, which never calls `buildDayPrompt` and therefore never calls `applyPromptPerturbation`. The live caller chain stops at the provider path, which requires `--driver ai`/`farmbench season` with a model provider.
- The state delta observed for `--perturbation renamed` is a **label**, not a prompt rewrite effect: `dispatcher-scripted.ts:60-77` calls `applyRunProvenanceToState` (`src/farmbench/runner/run-provenance.ts:99-118`), which stamps `state.runConfig.perturbationProfile`. Probe hashes: plain `718082a3…`, baseline `8ef4a986…`, renamed `b6c45d43…` — all identical in steps and NAV.

## Fix

1. Document that `run --perturbation` is label-only for deterministic drivers; point the round-trip probe at the provider/season path.
2. If the probe must work on `run`, add a provider-free driver that calls `buildDayPrompt` and `translatePerturbedCall` on scripted calls before `invokeTool` (see stage 5).

## Evidence citations

`lat.md/providers.md#Fidelity and perturbation:25-29`; `lat.md/runner-internals.md#Replay timelines and perturbation:73-77`; `src/farmbench/runner/perturbation.ts:1-8,202-236`; `src/farmbench/providers/prompt.ts#buildDayPrompt:295`; `src/farmbench/providers/session.ts#runProviderDay:313,487-515`; `src/farmbench/cli/commands/run.ts:110-112,158-159,212-227`; `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:36-102`; `src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState:99-118`; probe `promptRenamedContainsAlias`, `promptRenamedObservationUnchanged`, `finalHash` rows.
