# Stage 2 — Prompt view

Does `applyObservability` change only the prompt view and leave canonical state untouched?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Pure transform, no state argument | `applyObservability(observation, options)` (`src/farmbench/runner/observability.ts:185-275`) accepts only an `Observation` | source-verified |
| `full` returns input unchanged | `src/farmbench/runner/observability.ts:190` | source-verified |
| Other levels return spreads/copies | `noisy` `:196-211`, `delayed` `:213-240`, `missing` `:256-274` | source-verified |
| Fields transformed with `map` | `transformFields` `src/farmbench/runner/observability.ts:98-117` | source-verified |
| No write-back to session state | Caller uses result only for prompt body (`src/farmbench/providers/prompt.ts:552-657`) | source-verified |
| Report key groups without exposing seed | `observabilityReportKey` `src/farmbench/runner/observability.ts:278-280`, hashed at `:194` | source-verified |

## Trace

- Tool/schema: prompt assembly, no tool schema change.
- Registration/availability: invoked from `buildDayPrompt` (`src/farmbench/providers/prompt.ts:530`) and `observationWithSessionContext` (`src/farmbench/runner/dispatcher-transcript.ts:91`).
- Handler: `applyObservability`.
- Engine mutation: none. Every branch returns a new object (or the same object for `full`); no mutation of the input.
- Scheduler/Night caller: none.
- Persisted state/invariants: nothing persists the projection.
- Observation/alert: level-specific notes attached under `observability` (`:202-209`, `:231-238`, `:266-273`).
- Ledger/NAV: untouched.
- Source symbol: `src/farmbench/runner/observability.ts#applyObservability`.
- Evidence class: source-verified.

## Result

Pass for view-only isolation. Minor defect: `full` returns before `reportKey` is computed, so full runs carry no fidelity grouping key (see findings F-10-02).
