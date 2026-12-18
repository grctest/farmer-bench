# Stage 4 — Scheduling, capacity and fatigue

**Question:** Does a standing duty place the operator on the right days, does `workerAvailable` respect duty/hours/fatigue, does `runNightDomainPasses` advance rest, can one operator drive two machines, do fatigue/overtime change no-show/injury risk, and does an over-capacity request queue with an actionable fallback rather than being paid and dropped?

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Standing duty placement | `workforce.ts#setStandingDuty` (343) validates `isCareTask(task)`, rotation in `#advanceStandingDuties` (693); called from `delegation.ts#advanceDelegationNight` (584) | source-verified |
| Standing duty for machine operations | `CARE_TASKS` (`care.ts:18–35`) contains only husbandry tasks; `manage_workforce` `roster` rejects non-care tasks (`workforce.ts:100–102`); a separate `setSprayStandingDuty` exists only for spray_hand | source-verified (MO-09) |
| Availability / rest | `labor.ts#workerAvailable` (499), `#fatigueGainForHours` (170), `NIGHT_FATIGUE_RECOVERY_POINTS` 12 (371); `labor-system.ts#nightFatigueAfterRecovery` (112) | source-verified |
| Night advancement | `labor-system.ts#runNightDomainPasses` (520) invoked at 1174 | source-verified |
| One operator / one machine | `runScheduler` `usedOperatorIds`/`claimedOperatorIds`/`usedMachineIds`/`claimedMachineIds` sets (`scheduler/index.ts:1088–1091`, `1264–1275`) | source-verified |
| No-show risk | `noShowProbFor` (`task-assignments.ts:432`) consumed by `workforce.ts:758` and `scheduler/index.ts:918` (`rollTaskAttendance` pauses with no wages) | source-verified |
| Heat injury risk | `safety-system.ts#heatInjuryFactor` (73) consumed by `labor-system.ts:824–836` Night injury roll with `approxDayHours` = `cycle.cappedHours` | source-verified |
| **Night fatigue/pay double-application** | `dailyLaborCycle` (164) pre-applies fatigue+premium; `createLaborSystem` then calls `updateWorkerDay` with raw hours and overtime enabled (`labor-system.ts:771–782`) | source-verified (MO-06) |
| Duty hours vs daily band | `setStandingDuty`/`advanceStandingDuties` gate a task only via `workerAvailable(task.hours)`; Night adds `dutyHours` raw to `hoursWorked` (`labor-system.ts:759–762`) | source-verified (MO-05) |
| Over-capacity fallback | `CAPACITY_SHORTFALL` effect with `enablingTool: 'hire_contractor'` (`scheduler/index.ts:1383–1402`); order stays queued | source-verified (MO-02 advisory) |

## Complete trace

- **Public tool/action + schema:** `manage_workforce(action=roster|run_round|gaps)`, `assign_task`, `hire_contractor`, `end_phase`/Night.
- **Registration / availability:** `assign_task` gated on an employed hand; standing-duty group in `workforce.ts`.
- **Handler:** `setStandingDuty`, `advanceStandingDuties`, `runDutyRound`, `workerAvailable`, `rollTaskAttendance`.
- **Engine mutation:** duty completions, worker fatigue/pay, order pause/resume bindings.
- **Scheduler/Night caller:** `advanceDelegationNight`→`advanceStandingDuties`; `createLaborSystem` Night block; `createSchedulerSystem` every tick.
- **Persisted state/invariants:** `standingDuties` seam, `dutyHoursForWorkerOnDay`, worker seams; `assertStandingDutiesState`.
- **Observation/alert:** `standingDutyAlerts`, `dutyStatus`, `DUTY_NO_SHOW`/`DUTY_LATE` notices, `CAPACITY_SHORTFALL`.
- **Ledger/NAV:** duty attendance reduces unpaid wages in `advanceStandingDuties`; `pay_payroll` settles once; contractor cost booked at booking/settlement.
- **Exact source symbols:** `setStandingDuty`, `advanceStandingDuties`, `workerAvailable`, `runNightDomainPasses`, `noShowProbFor`, `heatInjuryFactor`, `CAPACITY_SHORTFALL`, `dailyLaborCycle`, `updateWorkerDay`.

## Assessment

**Partial.** Capacity, exclusivity, no-show, heat injury and Night rest are live. Three defects remain: no machinery standing duty (MO-09), Night fatigue/overtime double-application (MO-06), and duty hours not cumulatively capped against scheduled hours (MO-05). Contractor fallback is advisory (MO-02).
