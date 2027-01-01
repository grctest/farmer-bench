# Stage 5 — Preflight

## Documented contract

`lat.md/providers.md#Adapters#Shared transport and preflight` says `preflightProvider` runs the adapter's own preflight, then model listing, then an optional one-token probe; a failed listing is an error rather than an empty catalog; a missing model is an error unless `requireModelListed` is false; an advertised context below `expectedContextTokens` is an error; context source is recorded as `model-list`, `explicit` or `unknown`; malformed/undeclared tool calls fail schema compatibility. `checkProvider` and `providerPreflight` are aliases of one implementation.

## What works

- `src/farmbench/providers/preflight.ts#preflightProvider` implements the checks; `providerPreflight` and `checkProvider` are `const` aliases (`preflight.ts:252-254`).
- The listed `contextTokens` zero/non-finite/negative handling and `requireModelListed` are handled and tested.
- Tests: `provider-contract.test.ts` covers `fails before a run for missing models, small context, and bad tools`, OpenRouter/Ollama preflight, and listing failures; all passed.
- `src/_elysia/app/src/routes/models.ts#providerModelsView` collects discovery with a 10 s timeout and exposes preflight status without invoking a model.

## Broken or missing

- No defect found; preflight does not send a scored probe prompt by default (scripted providers keep deterministic scripts).

## Fix

- None required.
