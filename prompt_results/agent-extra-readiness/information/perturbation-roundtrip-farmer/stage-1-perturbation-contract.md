# Stage 1 — Perturbation contract

Does `applyPromptPerturbation` rewrite only prompt text and leave canonical state untouched?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Takes and returns a string only | `src/farmbench/runner/perturbation.ts:225-260` | source-verified |
| Baseline returns input | `:231` | source-verified |
| Renames only the `Available tools:` line | `:233-239` | source-verified |
| Adds interface-variant lines | `:240-259` | source-verified |
| Applied at prompt assembly | `src/farmbench/providers/prompt.ts:660-666` | source-verified |
| Module contract says calls are translated back | `src/farmbench/runner/perturbation.ts:1-8` | source-verified |

## Trace

- Tool/schema: prompt assembly only.
- Registration/availability: `buildDayPrompt` (`src/farmbench/providers/prompt.ts:660`).
- Handler: `applyPromptPerturbation`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: prompt text only.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/runner/perturbation.ts#applyPromptPerturbation`.
- Evidence class: source-verified.

## Result

Pass for state isolation. The rename is limited to the one `Available tools:` line (see F-12-03 for mixed namespaces elsewhere in the prompt).
