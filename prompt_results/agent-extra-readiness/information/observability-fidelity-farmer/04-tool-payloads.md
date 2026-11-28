# Stage 4 — Tool payloads

**Question:** do tool results and payloads carry the same values at every fidelity level?

## What works

- Mutation tool results bypass projection (`src/farmbench/runner/dispatcher-transcript.ts:70`), and `invokeToolAsync` replaces only `result.data` (`src/farmbench/runner/dispatcher.ts`), leaving canonical state and mutation envelopes intact. **[source-verified]**

## What is broken / missing

- **F1 (MEDIUM, residual):** `observationWithSessionContext` applies `applyAgentObservability(data, ...)` to every read-only tool result (`src/farmbench/runner/dispatcher-transcript.ts:63,72,88`). `src/farmbench/runner/observability.ts#projectValue:367-421` scales `NOISY_NUMERIC_KEYS` entries, drops current-day keys at `delayed`, filters `MISSING_RECORD_KEYS` at `missing`, and adds an `observability` metadata object at the root (`observability.ts:415-421`). Read payloads are therefore not byte-identical across levels — the stage-4 promise is false for reads. **[source-verified]**
- **F2 (MEDIUM, residual):** at `missing`, `projectValue` filters arrays whose key is in `MISSING_RECORD_KEYS` (including `'items'`, `observability.ts:290-312,375-380`) but leaves sibling `total` and `nextCursor` canonical. `src/farmbench/tools/registry/observe.ts#optionalPage` returns `{items,total,nextCursor,limit}`, so the agent sees a `total` that no longer matches the returned rows and a cursor computed against the unfiltered set. **[source-verified]**

## How to fix

- If identical payloads are required, remove `applyAgentObservability` from the dispatcher path and keep fidelity at `buildDayPrompt` only; otherwise relabel the contract as "canonical state and mutation envelopes identical; read views fidelity-projected". For F2, recompute `total = items.length` and drop/recompute `nextCursor` after filtering, and add a `viewConsistent` flag. Symbols: `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`, `src/farmbench/runner/observability.ts#projectValue`.
