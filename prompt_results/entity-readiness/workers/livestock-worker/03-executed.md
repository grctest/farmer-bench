# Stage 3 - Executed

**Gate:** real handler, synchronous mutation, scheduler/Night runs.

| Check | Evidence | Class |
|---|---|---|
| Duty round executes | `runDutyRound` seeded attendance and status handling (`src/farmbench/engine/workforce.ts:618-830`) | source-verified |
| Night materialises duties | `advanceStandingDuties` inside the labour Night pass (`lat.md/machinery-labor.md`; `labor-system.ts`) | source-verified |
| No-show/late mutate pay and morale | `workforce.ts:760-805` | source-verified |
| Chores bind real hours | `planChore` + `recordOperatorHoursWorked` (`src/farmbench/engine/task-assignments.ts`; `labor.ts:588-619`) | source-verified |

Trace: tool `manage_workforce`/`assign_task` · handler duty round · mutation duty completions, worker pay/morale · Night `advanceStandingDuties` · persisted seam `assertStandingDutiesState` · observation `standingDutyAlerts` · ledger wages · symbols `runDutyRound`, `advanceStandingDuties` · source-verified.

Assessment: Pass.
