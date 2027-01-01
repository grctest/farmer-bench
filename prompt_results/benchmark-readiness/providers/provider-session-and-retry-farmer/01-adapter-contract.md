# Stage 1 — Adapter contract

## Documented contract

`lat.md/providers.md#Provider contract` says `ProviderAdapter` is the adapter interface with `ProviderRequest`/response carrying text, tool calls, usage and latency; `toOpenAiMessages`/`toOllamaMessages` render canonical `ProviderMessage`s; `requestFingerprint`/`promptFingerprint` pin identity; `usageFromTotal`/`splitUsage` normalize token accounting; adapters never read or mutate farm state.

## What works

- `src/farmbench/providers/types.ts#ProviderAdapter`, `ProviderRequest`, `ProviderResponse`, `ProviderTool`, `ProviderToolCall`, `ProviderMessage` define the normalized boundary; responses carry `text`, `model`, `tokensUsed`, `usage`, `latencyMs`, `finishReason`, `toolCalls`, optional `promptFingerprint`.
- `src/farmbench/providers/types.ts#requestFingerprint` hashes `{prompt}` or `{prompt, messages}`; `promptFingerprint` hashes `{prompt}`; `usageFromTotal` leaves prompt/completion at 0 instead of inventing a split; `splitUsage` normalizes.
- `src/farmbench/providers/scripted.ts#ScriptedProvider` and `mock.ts#MockProvider` are in-process deterministic adapters; `ScriptedProvider` records every request, increments `invocations`, supports function steps, typed errors and default usage from prompt length.
- Tests: `tests/unit/providers/provider-contract.test.ts` covers OpenRouter/Ollama normalization, scripted/mock replay, preflight matrix; passes except one floor test that timed out at the 5 s test bound (ran ~21 s).

## Broken or missing

- No contract defect found. (The floor timeout is a test-runner bound issue; see stage 11.)

## Fix

- None required.
