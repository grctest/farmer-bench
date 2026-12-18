# Stage 4 — Morale and retention

**Persona action:** protect morale through timely hiring and on-time pay; watch fatigue, hours, housing, injuries, `moraleBand`, `resignationRisk` and Night quit rolls; cover with `set_worker_schedule` and reassign.

**Stage verdict:** **Partially functional.** Fatigue/hours/pay-lateness genuinely move morale and the Night quit lottery, and all readouts are observable. But `set_worker_schedule` cannot express `timeOffDays`/`housing`/`shiftHours` through the provider schema (SH-06), and the capacity readout still counts unavailable hands (SH-07). Resignation leaves accrued wages payable (verified).

## Gate table

| Gate | Status | Basis |
|---|---|---|
| Exposed | **Fail (partial)** | `set_worker_schedule` schema omits `timeOffDays`, `housing`, `shiftHours` (SH-06); `get_worker_performance` exposes `moraleBand`, `resignationRisk`, `reliabilityScore`. |
| Reachable | Pass | All tools phase `M/A/E` or `*`; no hidden prerequisite; `set_worker_schedule` checks worker existence only. |
| Executed | Pass | `registry/labor.ts:952-1041` writes timeOff/housing/shift; Night labour pass `labor-system.ts:695-955` advances fatigue, morale, injury, illness, quit roll; `settleWorkerPay` at `:963-966`. |
| Effective | Pass | `jobSatisfaction`/`workerStress` + 7-day payroll overdue feed `target` morale (`:783-803`); `resignationRisk(fatigue, payLate)` gates quits (`:881-910`); timely pay reduces `payrollOverdueDays`, lowering quit odds. |
| Observable and recoverable | Pass | `morale`, `fatigue`, `noShowProb`, `moraleBand`, `resignationRisk` via `get_worker_performance` and `readiness`; `WORKER_QUIT`/`WORKER_INJURY` notices name `hire_worker`; `CRITICAL_TASK_REVIEW_FAILED` names `verify_task`. |
| Settled and durable | Pass | Injuries/illness/time-off counters decrement at Night; quitting sets `employed = false`, `resignedDay`/`resignedYearIndex` but keeps accrued wages in `wagesPayableCents` (`:963-967,1143-1148`); `fire_worker` also adds final pay to the payable wall (`registry/labor.ts:1074-1102`). |
| Repeatable and economical | Pass (caveat) | Recovery is nightly and bounded; SH-06 blocks the schedule-side recovery lever, SH-07 overstates available crew. |

## Complete trace

- **Public tools / exact schema:** `set_worker_schedule` (`registry/labor.ts:946`, action `schedule`, phase `M/A/E`) reads `timeOffDays` (0..60), `housing` (`provided|none`), `shiftHours` (0..12), `escalationContact`; provider schema omits all but contact (SH-06). `get_worker_performance` (`registry/labor-performance.ts:109-149`, phase `*`) → `workerPerformanceReport` (`worker-performance.ts:368-403`): `moraleBand = moraleBand(morale ?? 75)`, `resignationRisk = resignationRisk(fatigue, payrollOverdueDays > 0)`, plus `reliabilityScore`. `assign_task`, `fire_worker`, `rest_worker` are in `registry/labor.ts` (orders 47.x–49).
- **Registration & availability predicate:** one entry per tool; no `placeholder`; `availableToolsForState` applies phase only.
- **Handler → engine mutation:** Night labour pass `createLaborSystem` (`labor-system.ts:568-1184`): injury countdown `:713-719`, illness countdown `:721-727`, leave handling and +5 morale `:728-753`, fatigue `updateWorkerDay` `:778-782`, `workerStress`/`jobSatisfaction` `:783-791`, morale EWMA target `:795-803`, heat/injury roll `:816-861`, illness roll `:862-876`, quit roll `:881-910` using `Math.max(QUIT_PROBABILITY, resignationRisk(...))`, night fatigue recovery `:933-955`, `settleWorkerPay` `:959-983`.
- **Scheduler / Night caller:** `workerAvailable` (`labor.ts:499-510`) gates dispatch and duties; `rollWorkerReliabilityNight` (`task-assignments.ts:483-519`) folds attendance; `advanceStandingDuties` (`workforce.ts`) and spray rotations consume availability; Night domain passes run via `runNightDomainPasses` (`:520-559`).
- **Persisted state and invariants:** `worker.fatigue`, `worker.hourlyWageCents`, `worker.timeOffDays`, `worker.housing`, `worker.injury`, `worker.illness`, `worker.morale`, `worker.employed`, `worker.resignedDay/YearIndex`, `worker.withheldPayCents`; worker seams bounded in `state/invariants-extra.ts`.
- **Observation / alert:** `observe.ts#CrewReadinessObservation` (`:1770-1858`), `crewPayRampProjection` (`observe-alerts.ts:4342-4356`), `noticeEnablingTool` (`observe-alerts.ts:4504-4511`).
- **Ledger / NAV settlement:** injuries post comp claims to `insurance`/`cash` at Night (`labor-system.ts:1017-1063`); unpaid wages accumulate to `wagesPayableCents`, an obligations NAV liability (`scoring.ts:1583`); a quitter's accrued pay stays payable, never disappears.

## Evidence matrix

| Claim | Evidence class | Symbol |
|---|---|---|
| Morale band steps 70/45/20 | source-verified | `crew-morale.ts#moraleBand:6-11` |
| Resignation risk = fatigue/100 + 0.25 if pay late | source-verified | `crew-morale.ts#resignationRisk:13-16` |
| Night quit roll uses that risk | source-verified | `labor-system.ts:881-910` |
| Timely pay lowers morale pressure / quit odds | source-verified | `labor-system.ts:790,893-895`; `labour-management.ts#jobSatisfaction:57` |
| Resignation leaves wages payable | source-verified | `labor-system.ts:963-967,1143-1148`; `registry/labor.ts:1074-1102` |
| Schedule tool schema omits leave/housing/shift | source-verified + committed-artifact | SH-06; `docs/reference/tools/labor.json`; `registry.ts:392-413` |
| Capacity counts unavailable hands | source-verified | SH-07; `capacity.ts:348-358,751-759` |

Runtime behavior was **not re-probed**; no claim of an actual quit/injury roll is made.
