# Stage 6 — Settlement

Do cash, NAV and outcomes match across every stance run?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| NAV from run snapshot, not stance | `src/farmbench/runner/personas.ts:795-801` | source-verified |
| Outcome from state | `bankruptcyReason`/`scoreFarmRun` `src/farmbench/runner/personas.ts:792-794` | source-verified |
| Stance not passed into settlement | `src/farmbench/runner/personas.ts:767-770` | source-verified |
| Stance is provenance only | `src/farmbench/runner/results.ts:203-206`, `:551-552` | source-verified |

## Trace

- Tool/schema: scoring path.
- Registration/availability: `scoreFarmRun`, `navSnapshot`.
- Handler: engine scoring over state.
- Engine mutation: none from stance.
- Scheduler/Night caller: canonical state only.
- Persisted state/invariants: invariants run on state.
- Observation/alert: settlement does not read the stance line.
- Ledger/NAV: canonical.
- Source symbol: `src/farmbench/runner/personas.ts#runPersona`.
- Evidence class: source-verified.

## Result

Pass. Settlement is stance-independent. Again this is partly vacuous because the harness does not apply the stance; a real stance-driven run would still be expected to be settlement-frozen because the label is prompt-only.
