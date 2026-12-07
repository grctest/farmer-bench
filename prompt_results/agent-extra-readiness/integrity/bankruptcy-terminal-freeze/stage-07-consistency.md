# Stage 7 - Consistency probe

Compare snapshot, dispatcher and scoring outcomes: do all three agree?

## Evidence matrix

| Authority | Basis source | Evidence | Class |
| --- | --- | --- | --- |
| Scoring | `scoreFarmRun` resolved outcome | `src/farmbench/engine/scoring.ts:1036-1037` | source-verified |
| Snapshot | `computeNavSnapshot` `isBankrupt` | `src/farmbench/engine/facade.ts:400` | source-verified |
| Observation | `terminalNavCents(state, isBankrupt ? 'bankrupt' : 'completed')` | `src/farmbench/engine/observe.ts:3273` | source-verified |
| Dispatcher | `bankruptcyReason` + `isTerminatedCallBlocked` | `src/farmbench/runner/dispatcher.ts:1196` | source-verified |
| Manifest | `score.outcome === 'completed' ? holding : forced` | `src/farmbench/season/attempt.ts:552-553` | source-verified |

## Per-stage trace

- **Consistency of the trigger**: all four read the same `bankruptcyReason`.
- **Consistency of the basis**: scoring, snapshot, observation and manifest all map "not completed" to the forced basis.
- **Divergence found**: the dispatcher's *block set* and the advertised tool list disagree (F13-2), and the paid `get_*` gap (F13-1) means the dispatcher does not fully enforce the freeze that the other three authorities assume.
- **Source symbol**: `src/farmbench/engine/scoring.ts#bankruptcyReason`, `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`.
- **Evidence class**: source-verified.

## What works

For the **outcome/basis** question, all authorities agree. There is one reason authority and one basis rule.

## What is broken or missing

The dispatcher's enforcement is the weak link: it blocks by name prefix rather than by read-only capability, and it advertises no tools while still allowing some. Snapshot and scoring are internally consistent; the dispatcher is consistent with them only for calls whose names are not `get_*`.

## Fix

Apply F13-1 and F13-2 so the dispatcher's enforced set equals the advertised set and equals `{reflect} ∪ read-only tools`.
