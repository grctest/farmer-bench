# Stage 4 — Dispatcher execution

Does the canonical call reach `invokeTool` and mutate real farm state?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Translated calls dispatched | `src/farmbench/providers/session.ts:911-913`, then `invokeBatch` | source-verified |
| Registry resolves canonical names | `findTool` `src/farmbench/tools/registry.ts:694-699` | source-verified |
| Unknown names preserved for `UNKNOWN_TOOL` | `src/farmbench/runner/perturbation.ts:179-182` | source-verified |
| Admission is by canonical name | `src/farmbench/runner/dispatcher.ts:1208-1237` | source-verified |

## Trace

- Tool/schema: canonical registry schema.
- Registration/availability: `availableToolsForSession` (`src/farmbench/runner/dispatcher.ts:512-529`).
- Handler: real tool handler.
- Engine mutation: real; the dispatcher commits the handler's replacement state.
- Scheduler/Night caller: unchanged.
- Persisted state/invariants: invariants run on the committed state.
- Observation/alert: envelopes are built from canonical results.
- Ledger/NAV: real handler effects.
- Source symbol: `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Evidence class: source-verified.

## Result

Pass. Perturbation is removed before the dispatcher, so execution is canonically identical. Not re-probed.
