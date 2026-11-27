# Stage 4 — Tool payloads

Do tool results and payloads carry the same values at every fidelity level?

## What works — canonical isolation

- `observationWithSessionContext` (`src/farmbench/runner/dispatcher-transcript.ts:63-95`) projects only when `isReadOnlyTool(tool)` is true (line 70). Mutation tool results pass through untouched (`return data`). **[source-verified]**
- `invokeToolAsync` (`src/farmbench/runner/dispatcher.ts:880-893`) applies projection to `result.data` only and still builds `final` from `result.ok`/`result.code`; `session.run.state` is never reassigned from `projected`. **[source-verified]**

## What is broken / missing

- Read-tool payloads are **not** the same across fidelity levels by design: `applyAgentObservability` → `projectValue` (`src/farmbench/runner/observability.ts:339-421`) scales `NOISY_NUMERIC_KEYS` values (314-321), drops current-day keys at `delayed` (396-399) and removes records whose key is in `MISSING_RECORD_KEYS` at `missing` (374-379). So the stage-4 literal requirement ("payloads carry the same values at every fidelity level") is not met for reads. **[source-verified]**
- Paginated reads become internally inconsistent at `missing`: `src/farmbench/tools/registry/observe.ts#optionalPage:142-150` returns `items`, `total`, `nextCursor`, `limit`; `MISSING_RECORD_KEYS` includes `'items'` (`observability.ts:299`), so `items` is filtered while `total` and `nextCursor` remain canonical. **[source-verified]**

## Fix

If byte-identical tool payloads are the contract, restrict fidelity to the prompt view only (drop `applyAgentObservability`). If read projection is intended, recompute `total`/`nextCursor` after filtering and label the payload `viewOnly: true`.
