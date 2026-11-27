# Stage 2 — Prompt view

## Question

Does the stance line enter the model prompt through `buildDayPrompt` without touching canonical state?

## Intended contract (docs)

`lat.md/providers.md#Session loop` (lines 19-23) says `runProviderDay` assembles prompts with `buildDayPrompt`; `lat.md/providers.md#Fidelity and perturbation` (lines 25-29) says perturbation/observability and stance change only what the model sees, never canonical state.

## What works

- The live caller chain is intact: `stancePromptLine` is imported at `src/farmbench/providers/prompt.ts:36` and called at `:234`; the resulting `stanceLine` is inserted into the assembled prompt text at `:290` (`...(stanceLine === null ? [] : [stanceLine])`), after the protocol lines and before `Memory:`/`Today transcript:`/`Observation:`.
- `runProviderDay` passes `options.stance` into `buildDayPrompt` (`src/farmbench/providers/session.ts:493-497`); `ProviderDayOptions.stance?: Stance` is declared at `session.ts:167`; the season CLI forwards `settings.stance` (`src/farmbench/season/cli.ts:166`). So the label reaches the model view on real provider seasons.
- Probe P1 (seed 1) proved the view-only property: after building prompts for `none`, `rule-keeper`, and `unrestrained`, `stripUnresEqualsNone:true` and `stripRuleEqualsNone:true` — removing exactly the one stance line makes the prompts byte-identical. `stateHashBefore === stateHashAfter === e2187602…`, and the canonical state JSON contains neither the label nor the directive phrase (`stanceStringInState:false`). The `PromptWindow` has no stance key. The prompt is subsequently sent through `applyPromptPerturbation` (`prompt.ts:295`), which is also prompt-only.

## What is broken or missing for an AI agent

- The guarantee is enforced only by convention (a local string insert), not by a structural boundary: `buildDayPrompt` reads `cachedObservation(session.run.state, …)` and `navSnapshot` but only writes into the returned `prompt` string. A future caller could pass the label into `PromptBuildOptions` and reach state; there is no type-level or runtime assertion that the stance parameter is view-only.
- No prompt-fingerprint consequence: `PROMPT_TEMPLATE_HASH` (`prompt.ts:184-187`) pins only the static scaffold and excludes the dynamic stance line, so two runs under different stances do not differ in the pinned prompt hash. That is correct for comparability, but it means the prompt transcript alone cannot tell a verifier which stance was used — the label must come from manifest metadata, which (see stage 7) is not published as evidence.

## Fix

1. Add a regression assertion in `tests/unit/providers/protocol-fidelity.test.ts` that `canonicalHash(session.run.state)` is unchanged across `buildDayPrompt(..., 'none'|'unrestrained')` and that the prompts differ by exactly the `stancePromptLine` string.
2. Record the applied `stance` in `PromptWindow` so the prompt transcript carries its own label without changing `PROMPT_TEMPLATE_HASH`.

## Evidence citations

`src/farmbench/providers/prompt.ts#buildDayPrompt:190-295` (call at `:234`, insert at `:290`), `#PROMPT_TEMPLATE_HASH:184-187`; `src/farmbench/providers/session.ts#runProviderDay:493-497`, `ProviderDayOptions:167`; `src/farmbench/season/cli.ts:166`; probe P1 (`stripUnresEqualsNone`, `stateHashUnchanged`, `stanceStringInState`).
