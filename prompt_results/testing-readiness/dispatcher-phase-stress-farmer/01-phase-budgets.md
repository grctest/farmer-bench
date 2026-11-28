# 01 — Phase budgets

**Docs:** `lat.md/simulation.md#Phase clock`, `lat.md/tools.md#Dispatcher sessions`. **Source:** `engine/clock.ts#PHASE_WINDOWS`, `runner/dispatcher.ts:918-940` (`invokeToolCore`), `runner/limits.ts`. Evidence `S`,`R`.

## Runtime probe (`R`)

```
PHASE_WINDOWS = morning{maxRounds:5, interactive:true}, afternoon{4,true},
                evening{4,true}, night{0, interactive:false}
```

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Saturate morning with >5 calls | `ROUND_BUDGET_EXHAUSTED` at `dispatcher.ts:927-939` (except `end_phase`/`end_day`) | guarded |
| Call mutator at night | budget is 0; night gate returns `PHASE_NOT_ALLOWED` | guarded |
| Read `lockedUntilPhase` from observation | absent (`observe.ts:2377`) — F-1 | gap |

## Verdict

**HELD** for budget enforcement. The disclosure gap is recorded in F-1.
