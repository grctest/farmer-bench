# Stage 3 - Fatigue gate

Does an over-fatigued operator fail the binding gate rather than bind anyway?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Internal predicate plus dispatch re-check. |
| Registration/availability | `workerAvailable`, `workerWithinDailyShiftCap` and owner fatigue cap. |
| Handler | Owner >=90 fatigue refused (`src/farmbench/engine/scheduler/index.ts:285-287`); hired hand `workerAvailable` excludes injury/illness/time-off and shift/fatigue bounds (`src/farmbench/engine/labor.ts:451-459`); daily shift cap (`src/farmbench/engine/scheduler/index.ts:316-320`). |
| Engine mutation | An active order whose bound operator becomes exhausted/injured/ill is paused with `operator_exhausted` (`src/farmbench/engine/scheduler/index.ts:788-824`). |
| Scheduler/Night caller | Dispatch, resume and the active-order loop. |
| Persisted state/invariants | Pause stamps persist; operator binding released per pause kind. |
| Observation/alert | `WORK_ORDER_PAUSED` effect and carry-over row. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/engine/labor.ts#workerAvailable`; `src/farmbench/engine/scheduler/index.ts` operator-exhaustion branch. |
| Evidence class | source-verified. |

## Trace

Fatigue is enforced both when binding a new operator and when re-checking an already-bound one. A hand who crosses the exhaustion cutoff mid-order pauses with zero progress instead of settling the whole order at nameplate rate. Night recovery is handled in the labour Night pass (`NIGHT_FATIGUE_RECOVERY_POINTS`).

This stage is functional.
