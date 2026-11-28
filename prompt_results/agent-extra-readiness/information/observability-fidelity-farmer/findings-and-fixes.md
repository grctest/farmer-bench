# Findings and fixes — observability-fidelity farmer

Re-run against current `src/`. All findings **[source-verified]** with file/symbol and live-caller chain. No `[runtime-probed]` evidence (bun unavailable; no provider authorization). No earlier finding was fixed by recent changes.

## F1 — MEDIUM: read-tool payloads are fidelity-projected, so they are not byte-identical (residual)

`src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext:63,72,88` applies `applyAgentObservability` to every read-only tool result. `src/farmbench/runner/observability.ts#projectValue:367-421` scales `NOISY_NUMERIC_KEYS`, drops current-day keys at `delayed`, filters `MISSING_RECORD_KEYS` at `missing`, and adds a root `observability` marker (`observability.ts:415-421`). Canonical state is untouched, but the stage-4 promise that tool results carry identical values at every fidelity level is false for reads. **[source-verified]**

**Fix:** if identical payloads are required, remove `applyAgentObservability` from the dispatcher path and keep fidelity at `buildDayPrompt` only; otherwise relabel the contract as "canonical state and mutation envelopes identical; read views fidelity-projected".

## F2 — MEDIUM: paginated read payloads become internally inconsistent at `missing` (residual)

`src/farmbench/tools/registry/observe.ts#optionalPage` returns `{items,total,nextCursor,limit}`. `MISSING_RECORD_KEYS` in `src/farmbench/runner/observability.ts:290-312` includes `'items'`, so `projectValue` filters `items` (`observability.ts:375-380`) but leaves `total` and `nextCursor` canonical. The agent sees a `total` that no longer matches the rows and a cursor over the unfiltered set. **[source-verified]**

**Fix:** after filtering at `missing`, recompute `total = items.length` and drop/recompute `nextCursor`; add a `viewConsistent` flag for verifiers.

## F3 — LOW: read-only classification relies on a name prefix with sparse overrides (residual)

`src/farmbench/tools/registry-types.ts#isReadOnlyTool:127-130` treats `name.startsWith('get_')` as read-only unless `readOnly === false`; only a few entries (e.g. `src/farmbench/tools/registry/info-advice.ts`) set the override. A future paid `get_*` tool lacking the flag would be projected and admitted to the reflection window (`dispatcher.ts`). **[source-verified]**

**Fix:** require an explicit `readOnly` boolean on every tool definition (default false) and add a registry-construction assertion; keep the prefix as a fallback warning.

## Passing checks

- `applyObservability` (`observability.ts:185-272`) returns projected copies and never accepts or writes `FarmState`. **[source-verified]**
- Live presentation callers: `src/farmbench/providers/prompt.ts`, `src/farmbench/runner/dispatcher-transcript.ts`. **[source-verified]**
- Mutation tool results bypass projection; `invokeToolAsync` replaces only `result.data`. **[source-verified]**
- `ToolEnvelope` `navCents`/`stateHash` and `scoreFarmRun` are canonical; fidelity cannot reach settlement. **[source-verified]**
