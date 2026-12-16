# Stage 4 - Effective

**Gate:** the intended variable changes and dependent reads consume persisted truth.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Fatigue changes availability | `workerAvailable` requires fatigue < 90 (`src/farmbench/engine/labor.ts:491-502`) | source-verified |
| Fatigue accrues at documented rate | `fatigueGainForHours = min(100, 5*max(0,hours-8))` (`labor.ts:163-168`) | source-verified |
| Nightly recovery | `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`labor.ts:363-366`) | source-verified |
| Overtime pay | `updateWorkerDay` pays `overtimeHours * wage * multiplier` (`labor.ts:171-191`) | source-verified |
| Two different caps coexist | `workerAvailable` checks requested hours <= shift*1.5 per call; `withinOperatorDailyShiftCap` checks the accumulated day (`labor.ts:491-502`, `:562-581`) | source-verified |
| Skill prices work | `workerSkillFactor` (`src/farmbench/engine/workforce.ts:1190-1208`) | source-verified |

## Trace

- Public tool/action: scheduler progress, payroll.
- Registry entry: labor/payroll entries.
- Schema: n/a.
- Availability predicate: worker employed.
- Handler: scheduler, settlement.
- Engine mutation: fatigue, pay accrued.
- Scheduler/Night caller: `createLaborSystem`.
- Persisted state/invariants: `WorkerState.fatigue/payAccruedCents`.
- Observation/alert: `OPERATOR_EXHAUSTED`.
- Ledger/NAV settlement: wages.
- Exact source symbols: `workerAvailable`, `withinOperatorDailyShiftCap`, `updateWorkerDay`.
- Evidence class: source-verified.

## Assessment

Partial: the exhaustion gate and overtime are effective, but `workerAvailable`'s per-call cap and the accumulated daily cap are two separate authorities; a caller that only checks `workerAvailable` can still exceed the day band across multiple orders (OPE-A2).
