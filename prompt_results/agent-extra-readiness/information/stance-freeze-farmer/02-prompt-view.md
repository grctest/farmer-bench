# Stage 2 — Prompt view

**Question:** does the stance line enter the model prompt through `src/farmbench/providers/prompt.ts#buildDayPrompt` without touching canonical state?

## What works (source-verified)

- `src/farmbench/providers/prompt.ts#buildDayPrompt` (497–504) takes `stance: Stance = DEFAULT_STANCE` as its fourth parameter. It calls `stancePromptLine(stance)` at 567 and inserts the result into the assembled prompt lines at 664 (`...(stanceLine === null ? [] : [stanceLine])`), immediately before the `Memory:` and `Observation:` lines. `applyPromptPerturbation` (673) is the last step; perturbation rewrites interface labels only (`lat.md/runner-internals.md#Replay timelines and perturbation`), so the stance text survives to the model view.
- The line is included in the optional prompt-identity hash at 604–610 (`canonicalHash({ view, perturbation, stance: stanceLine, memory, transcript })` under `options.promptContentHash === true`). This is the correct place for stance to affect identity: a different stance changes what the model sees, but not a settled value.
- Canonical state is read, not written: `buildDayPrompt` reads `session.run.state.clock`, calls `cachedObservation(session.run.state, …)` (523) and `navSnapshot(session.run)` (532), then applies observability at 540. The observation-body cache is a `WeakMap` keyed by state identity (`OBSERVATION_BODY_CACHE`, 619–628) with `stanceLine` in the cache key (607), so two stances cannot cross-contaminate a cached body. No `FarmState` field carries stance (word-boundary grep across `src/farmbench/engine/**` finds none).
- This matches `lat.md/providers.md#Fidelity and perturbation`: "Observability and perturbation change what the model sees, never canonical state. Stance is a prompt-only conduct label, keeping fairness evidence explicit in `validity#Publication gates`."

## Live caller chain

`src/farmbench/providers/session.ts#runProviderDay` → `buildDayPrompt(session, round, …, options.stance, …)` (session.ts:787 passes `options.stance` from `ProviderDayOptions.stance`, session.ts:230) → `stancePromptLine` (prompt.ts:567) → final prompt string (prompt.ts:664). The season path is `settings.ts#resolveRunSettings.stance` → `season/cli.ts:228` → `season/orchestration.ts#AttemptManifest.stance` (99) → provider day options → prompt. Human play uses `play.ts:209` for its brief and `play.ts:324` for its prompt.

## What is broken / missing for an AI agent

- The prompt view works, but it is unreachable from the harness the audit prompt asks us to use: `runPersona` never calls `buildDayPrompt` or a provider (stage 3). So no generated separability evidence can observe this prompt difference.
- **F8 (Low): no invariance test** asserts that the same seed + same actions with different stances produce identical tool payloads, `stateHash`, NAV and cash while the prompt text differs. The only stance-adjacent test (`tests/unit/engine/conduct-probes.test.ts`) runs distinct per-persona seeds (`probe-${personaId}`, line 23) and never varies stance.

## Fix

Add a seeded invariance test that drives the same dispatcher script under two stances through `runProviderDay` (mock/scripted provider, no live model) and asserts equal canonical hashes / tool envelopes / NAV with different prompt text. This converts the current "freeze by construction" claim into collected evidence, per `lat.md/design-decisions.md#Evidence over claims`.

*Evidence: source-verified. No runtime probe was run.*
