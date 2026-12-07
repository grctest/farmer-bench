# Stage 2 — Renamed tool list

Does `perturbedToolList` give the model consistent renamed names for the phase's tools?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Stable suffix per profile | `renamed.toolSuffix='_v2'` at `src/farmbench/runner/perturbation.ts:50-56` | source-verified |
| List maps every name | `:138-143` | source-verified |
| Name helper | `perturbedToolName` `:111-119` | source-verified |
| Reverse helper | `canonicalToolName` `:122-135` | source-verified |
| Native schemas renamed | `providerToolsForSession` `src/farmbench/providers/prompt.ts:1057-1076` (`:1071`) | source-verified |
| Text list renamed | `src/farmbench/runner/perturbation.ts:237` | source-verified |

## Trace

- Tool/schema: provider tool list.
- Registration/availability: `availableTools(session)` intersected with `exportToolSchemas()` (`src/farmbench/providers/prompt.ts:1061-1068`).
- Handler: `perturbedToolList` / `perturbedToolName`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: renamed names appear in the prompt and native schemas.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/runner/perturbation.ts#perturbedToolList`.
- Evidence class: source-verified.

## Result

Pass for the tools that go through these two paths. Enabling-tool hints and the core-tool cheat-sheet are not renamed (F-12-03).
