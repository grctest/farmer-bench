# Stage 7 — Settlement

Do cash, NAV and outcomes match across fidelity levels for the same seed and actions?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Settlement reads engine state, not observation | `scoreFarmRun` / `navSnapshot` operate on `FarmRun`, e.g. `navSnapshot(session.run)` at `src/farmbench/providers/prompt.ts:522` | source-verified |
| Projection is not persisted to the run | No caller writes `applyObservability` output into `FarmRun.state` (callers: `src/farmbench/providers/prompt.ts:530`, `src/farmbench/runner/dispatcher-transcript.ts:91`, `src/farmbench/runner/play.ts:179`) | source-verified |
| Envelope NAV is snapshot-derived | `navSnapshot` in dispatcher envelope construction | source-verified |

## Trace

- Tool/schema: settlement/scoring path.
- Registration/availability: `scoreFarmRun`, `navSnapshot` from the facade.
- Handler: engine scoring over state.
- Engine mutation: none from fidelity.
- Scheduler/Night caller: Night tick operates on canonical state, not on projected views.
- Persisted state/invariants: invariants run on canonical state.
- Observation/alert: settlement never reads the projected observation.
- Ledger/NAV: ledger balances are canonical; NAV is terminal-basis from state.
- Source symbol: `src/farmbench/engine/scoring.ts` (+ `navSnapshot`).
- Evidence class: source-verified.

## Result

Pass. Fidelity cannot change settlement because no settlement path consumes the projected view. Runtime equality across levels is not re-probed.
