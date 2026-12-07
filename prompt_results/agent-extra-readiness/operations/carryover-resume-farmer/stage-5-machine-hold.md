# Stage 5: Machine hold

Is `MACHINE_HOLD_DAYS` honored before a held order can resume?

**Verdict: Functional with an off-by-one boundary.** The hold bounds machine retention; it is not itself a resume gate.

| Trace field | Evidence |
|---|---|
| Tool/schema | `MACHINE_HOLD_DAYS = 5` (`carry-over.ts:93`), `isStale` (`:396-405`), `releaseStaleMachine` (`:413-425`), `reassignStaleMachine` (`:435-454`) |
| Registration/availability | exported; used by the Night pass (`scheduler/index.ts:2177`) and resume rebinding (`:1557-1587`) |
| Handler | `isStale` returns `pausedDays > MACHINE_HOLD_DAYS` |
| Engine mutation | after the hold, `machineId` is cleared and `stale` set; a stale order can later claim a free compatible machine |
| Scheduler/Night caller | Night carryover pass; weather-resume binding handover |
| Persisted state/invariants | `machineId`, `stale` persisted; `boundMachineIds` excludes paused orders whose machine was released |
| Observation/alert | `machineHoldRemainingDays` in `CarryoverObservation` (`observe.ts:2742-2744`), `stale` flag |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/scheduler/carry-over.ts#isStale` |
| Evidence class | source-verified |

Resume itself requires a non-null `machineId` (`resumeWorkOrder`, `work-orders.ts:818-820`); the hold releases that binding so a resume must re-acquire a machine. The strict `>` means an order paused exactly 5 days keeps its machine for one more day; the observation reports `machineHoldRemainingDays = 0` at day 5 while `isStale` is still false (FB-07-04, Low).
