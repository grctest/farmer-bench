# Findings and fixes — observability-fidelity farmer

All findings **[source-verified]** with file/symbol and live-caller chain. No runtime probe (`bun` unavailable).

## F1 — MEDIUM: read-tool payloads are fidelity-projected, so they are not byte-identical across levels

`src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext:70-77` applies `applyAgentObservability(data, ...)` to every read-only tool's result data; `src/farmbench/runner/observability.ts#projectValue:366-421` scales `NOISY_NUMERIC_KEYS`, drops current-day keys at `delayed`, and filters records in `MISSING_RECORD_KEYS` at `missing`. Live chain: `invokeToolCore` result → `observationWithSessionContext` (`dispatcher.ts:881-887`) → envelope `data`. Canonical state is untouched, but the stage-4 promise that tool results carry the same values at every fidelity level is false for reads.

**Fix:** if identical payloads are required, remove `applyAgentObservability` from the dispatcher path and keep fidelity at `buildDayPrompt` only; otherwise relabel the contract as "canonical state and mutation envelopes identical; read views fidelity-projected".

## F2 — MEDIUM: paginated read payloads become internally inconsistent at `missing` fidelity

`src/farmbench/tools/registry/observe.ts#optionalPage:142-150` returns `{items, total, nextCursor, limit}` for `get_work_orders`, `get_fields`, `get_inventory`, `get_notices`. `MISSING_RECORD_KEYS` in `src/farmbench/runner/observability.ts:289-312` includes `'items'`, so `projectValue` filters `items` (line 374-379) but leaves `total` and `nextCursor` canonical. The agent sees a `total` that no longer matches the returned rows and a cursor computed against the unfiltered set.

**Fix:** after filtering at `missing`, recompute `total = items.length` and drop/recompute `nextCursor`; add a `viewConsistent` flag so verifiers can distinguish projected pagination.

## F3 — LOW: read-only classification relies on a name prefix with sparse explicit overrides

`src/farmbench/tools/registry-types.ts#isReadOnlyTool:127-130` treats `name.startsWith('get_')` as read-only unless `readOnly === false`. Only `src/farmbench/tools/registry/info-advice.ts:210` (`get_advice`) sets the override. A future paid `get_*` tool lacking the flag would receive fidelity projection and be admitted in the reflection window (`dispatcher.ts:494-507`).

**Fix:** require an explicit `readOnly` boolean on every tool definition (default false) and add a registry-construction assertion; keep the prefix only as a fallback warning.

## Passing checks (source-verified)

- `applyObservability` (`observability.ts:185-272`) returns projected copies and never accepts or writes `FarmState`.
- Live presentation callers: `src/farmbench/providers/prompt.ts:373-390`, `src/farmbench/runner/dispatcher-transcript.ts:72,88`.
- Mutation tool results bypass projection (`dispatcher-transcript.ts:70`), and `invokeToolAsync` replaces only `result.data` (`dispatcher.ts:880-893`).
- `ToolEnvelope` `navCents`/`stateHash` come from canonical session state; fidelity cannot reach `scoreFarmRun`.
- `observabilityReportKey:275` + canonical hash at line 194 give a level/seed grouping artifact without leaking the raw seed.
