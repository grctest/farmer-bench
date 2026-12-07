# Stage 6 - Caller override probe

Pass a caller-supplied `completed` outcome to scoring: is it overridden by bankruptcy?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| `scoreFarmRun` forces `bankrupt` | Yes | `src/farmbench/engine/scoring.ts:1034-1037` | source-verified |
| Basis selection uses resolved outcome | Yes | `src/farmbench/engine/scoring.ts:1058-1084` | source-verified |
| `assessNavAcrossStates` inherits it | Yes | `src/farmbench/engine/state/nav.ts:48-61` | source-verified |
| Override spec | Yes | `tests/unit/scoring/nav-basis.test.ts:45-55` | committed-artifact |

## Per-stage trace

- **Tool/schema**: `scoreFarmRun(openingState, terminalState, outcome?, pricers?)`.
- **Registration/availability**: engine + public barrel re-export.
- **Handler**: computes `bankrupt = bankruptcyReason(terminalState) !== null` and `resolvedOutcome = bankrupt ? 'bankrupt' : (outcome ?? 'completed')`.
- **Engine mutation**: none; pure scoring.
- **Scheduler/Night caller**: attempt finalization passes the day outcome through `DAY_OUTCOME_TO_FARM_OUTCOME`, then `scoreFarmRun` re-resolves it (`src/farmbench/season/attempt.ts:549-550`).
- **Persisted state/invariants**: manifest `outcome` is `score.outcome`, never the raw caller value (`src/farmbench/season/attempt.ts:566`).
- **Observation/alert**: `assessNavAcrossStates` reports `terminalBasis:'forced'` whenever `score.outcome !== 'completed'` (`src/farmbench/engine/state/nav.ts:57`).
- **Ledger/NAV**: terminal NAV is the forced breakdown.
- **Source symbol**: `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- **Evidence class**: source-verified; committed-artifact for the spec.

## What works

A caller cannot select the holding basis for a bankrupt terminal state. The committed spec passes `'completed'` explicitly and asserts `score.outcome === 'bankrupt'`, `score.terminal.total === score.terminalBases.forced.total`, and the matching `profitCents` (`tests/unit/scoring/nav-basis.test.ts:45-55`).

## What is broken or missing

None found.

## Fix

None.
