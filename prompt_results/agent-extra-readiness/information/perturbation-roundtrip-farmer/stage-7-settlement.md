# Stage 7 — Settlement

Do cash, NAV and outcomes match across all perturbation profiles?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Settlement reads canonical state | `scoreFarmRun`/`navSnapshot` over `FarmRun` | source-verified |
| Perturbation label not persisted into rules | `src/farmbench/runner/run-provenance.ts:24`, `:70` records a label only | source-verified |
| Translated args determine mutation | `src/farmbench/providers/session.ts:911-913` | source-verified |
| Units translation asymmetry | `src/farmbench/runner/perturbation.ts:153-177` vs `288-305` | source-verified |

## Trace

- Tool/schema: scoring path.
- Registration/availability: engine scoring.
- Handler: handlers over canonical args.
- Engine mutation: real.
- Scheduler/Night caller: canonical.
- Persisted state/invariants: canonical.
- Observation/alert: not consulted by settlement.
- Ledger/NAV: terminal-basis from state.
- Source symbol: `src/farmbench/engine/scoring.ts`.
- Evidence class: source-verified.

## Result

Conditional. Settlement cannot depend on the perturbation label, but it can differ if translation changes the arguments (units). Equality across profiles is therefore only guaranteed when the model's submitted args are canonical-equivalent.
