# Stage 2 — Window discovery

## Question

Is the per-round prompt budget explicit, model-derived, or a degraded 12k fallback — and is the degraded path silently shrinking the window?

## Intended contract (docs)

`lat.md/providers.md#Session loop` (19–23) says `runProviderDay` sizes prompts with `discoverObservationChars`. `lat.md/providers.md#Fidelity and perturbation` (25–29) requires that observability/perturbation change what the model sees, never canonical state. `lat.md/providers.md#Retries, telemetry, and evidence` (31–35) expects degraded context to leave transcript evidence; `lat.md/error-model.md#Fallback warnings` (33–37) requires recoverable degradations to be recorded rather than swallowed. `lat.md/providers.md#Prompt module` (37–41) names the default 12k-character window.

## What works

- `discoverObservationChars` (`src/farmbench/providers/session.ts#discoverObservationChars:229-281`) has four explicit, distinct outcomes, all observed with fixed-seed adapters:
  - explicit `5000` → `{maxChars:5000, source:'explicit', contextTokens:1250, degraded:false}`;
  - `ScriptedProvider` with a listed 2000-token model → `{maxChars:8000, source:'model-context:2000', degraded:false}`;
  - `MockProvider` with a 1500-token model → `{maxChars:6000, source:'model-context:1500', degraded:false}`;
  - no listed models → `{maxChars:12000, source:'default', degraded:false}`.
- The suspected seam — "a degraded listing silently shrinks the window" — is **not present**: a `listModels()` that throws returns the same 12000 chars but with `source:'fallback:list-error'`, `degraded:true` and the error string. The comment at lines 264–266 explicitly documents that a failed listing is not an empty listing.
- The degraded signal is surfaced outward: `ProviderDayResult` carries `contextSource`, `contextTokens`, `contextDegraded` and `contextError` (`session.ts#result:441-470`), and each transcript entry records `contextSource`/`contextTokens` (e.g. line 541–542). So reports can distinguish a discovered 12k from a fallback 12k.
- `CHARS_PER_TOKEN = 4` (`prompt.ts:83`) is the single conversion used by both discovery and the output-token reserve.

## What is broken or missing for an AI agent

- The budget is not agent-observable inside the run: no observation field or tool exposes the discovered `maxChars`/source, so an agent cannot tell whether it is operating under a degraded fallback (it only sees the consequences via trimming/overflow).
- `discoverObservationChars` trusts `model.contextTokens` from `listModels()` without validating it against a floor/ceiling; a model advertising a tiny context silently produces a tiny window (source `model-context:N`, `degraded:false`). The probe's 2000-token model yields only 8000 chars, below the default 12k, with no degraded flag.
- `runProviderDay` forwards the discovery result through `options.contextWindow` verbatim (line 324–333); a caller-supplied degraded discovery can bypass the fallback bookkeeping entirely.

## Fix

1. Project the discovery result into `buildObservation` (e.g. a `promptWindow` view with `maxChars`, `source`, `degraded`) so the agent can see its own window and react to a degraded run.
2. Add a sanity floor to model-derived contexts (reject implausibly small `contextTokens` into `fallback:list-error` with a recorded reason) rather than treating every positive number as authoritative.
3. Validate a caller-supplied `options.contextWindow` against the same floor and preserve `degraded`/`error` fields on the day result.

## Evidence citations

`src/farmbench/providers/session.ts#discoverObservationChars:229-281`, `#runProviderDay:324-333`, `#result:441-470`; `src/farmbench/providers/prompt.ts#CHARS_PER_TOKEN:83`, `#buildDayPrompt:302-305`; seed-1 probe fields `discovery.explicit`, `discovery.scriptedNoModels`, `discovery.scriptedModelCtx`, `discovery.mockModelCtx`, `discovery.listError`.
