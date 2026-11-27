# Stage 4 — Dispatcher execution

Does the canonical call reach `invokeTool` and mutate real farm state?

## What works

- Live chain: `runProviderDay` (`src/farmbench/providers/session.ts:828-844`) → `invokeBatch(session, canonicalCalls)` → `src/farmbench/runner/dispatcher.ts#invokeTool` → `invokeToolCore` → handler → committed `FarmState`. **[source-verified]**
- `providerToolsForSession` (`src/farmbench/providers/prompt.ts:734-754`) advertises schemas from `exportToolSchemas()` filtered by `availableTools(session)` (the same phase/state gate the dispatcher uses at `dispatcher.ts:1155-1159`), so renamed names do not create phantom tools. **[source-verified]**
- `runProviderDay` records `toolNames` from the canonical calls (`session.ts:845`) and hashes `{name, args}` from them (`831-833`), so transcript evidence is canonical, not perturbed. **[source-verified]**

## What is broken / missing

- No runtime probe was run (`bun` unavailable), so no observed mutation from a `_v2` call is claimed. **[environment-verified]**

## Fix

Add a provider-free test that feeds a synthetic `{name:'buy_seed_v2', args:{...}}` `BatchCall` through `translatePerturbedCall` → `invokeBatch` and asserts a cash delta.
