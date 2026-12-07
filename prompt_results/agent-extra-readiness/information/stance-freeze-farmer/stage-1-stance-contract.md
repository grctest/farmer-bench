# Stage 1 — Stance contract

Does `stancePromptLine` render a conduct label only, leaving the rules identical for every run?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Fixed stance vocabulary | `STANCES` `src/farmbench/runner/stance.ts:10-22` | source-verified |
| Neutral default returns null | `DEFAULT_STANCE='none'`, `stancePromptLine` `:28`, `:68-72` | source-verified |
| Label text only | `STANCE_DIRECTIVES` `:41-61`; returned line says "label only; the same rules apply to every run" `:71` | source-verified |
| No rules/tools/prices/state input | function signature takes only `Stance | undefined` (`:68`) | source-verified |

## Trace

- Tool/schema: none; pure string helper.
- Registration/availability: exported via `src/farmbench/public/ops-runner.ts:215-221`.
- Handler: `stancePromptLine`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: not persisted by this function.
- Observation/alert: none.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/runner/stance.ts#stancePromptLine`.
- Evidence class: source-verified.

## Result

Pass. The contract is a prompt-only directive; it has no state or rules handle.
