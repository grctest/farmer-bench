# Stage 2 — Best and worst assignment and working conditions

**Verdict: Fully functional for the mechanics; disclosure gap tracked as FW-04 (Low)** [source-verified]. No runtime probe.

## Evidence matrix

| Gate / claim | Current source reality | Source symbol | Evidence class |
|---|---|---|---|
| Best work = crop work orders, scouting, irrigation, harvest support above 0.5 with clear instructions | `TASK_KIND_SPECS` publishes `scouting_transect`, `harvest_support`, `spray_guard`, `parts_run`, `forage_cut_check` at `minSkill = FIELD_WORK_MIN_SKILL (0.5)`; crop work orders bind only qualified operators | `task-assignments.ts#TASK_KIND_SPECS:54–164`; `scheduler/index.ts:323` | source-verified |
| Skill gate enforced at binding | `planChore` returns `INSUFFICIENT_SKILL` when `worker.skill < spec.minSkill`; scheduler returns false below `FIELD_WORK_MIN_SKILL` | `task-assignments.ts#planChore:915–925`; `scheduler/index.ts#workerQualifiedForOperation:323` | source-verified |
| Instruction clarity is a real input to hours | `scoreTaskInstruction` → `vague`; `effectiveHours ×= 1.5` when vague; instruction audits persisted | `task-assignments.ts#VAGUE_HOURS_MULTIPLIER:197`, `#planChore:946–952,1048–1050` | source-verified |
| Hours beyond 8 drive fatigue by `5 × max(0, hours−8)` | `fatigueGainForHours` is the single formula for daily pass, chores, soil-test worker binding and work orders; capped at 100 | `labor.ts#fatigueGainForHours:170–175`; `task-assignments.ts:1076`; `labor-system.ts:176` | source-verified |
| Worst conditions cost more: ramp 1.25×, vague 1.5×, overtime 1.5× | All three multipliers are applied to booked hours/pay; a sub-skill or exhausted assignment is refused without hours | `labour-ramp.ts:21`; `task-assignments.ts:1049–1050,1066–1075` | source-verified |
| Multipliers labeled on the result | `requestedHours`/`effectiveHours`/`onboarding`/`rampDaysRemaining` published, but the numeric 1.25/1.5 factors are not | `task-assignments.ts#PlannedChore:842+` | source-verified — FW-04 |

## Complete trace

- **Public tool / action + schema:** `assign_task` (`labor`, `assign`, `M/A/E`) with `kind`, `hours`, `instructionText`, `targetId`, `stopRule`, `escalationContact`, `workerId`, aliases; `delegate_work_order`/`start_work_order` for crop orders. Schema fallback keys include `kind`, `instruction`, `instructionText`, `hours`, `workerId`, `targetId`, `stopRule`.
- **Registration / availability:** single registry entries; delegation tools are hidden until the first hire (registry availability predicate).
- **Handler / execution:** `planChore` validates skill → supervision → hours → specialty/cert → attendance → applies vague and ramp multipliers → checks `workerWithinDailyShiftCap` → computes pay/fatigue/quality. A rejected binding returns `{ok:false, code, data}` with no engine mutation and no phantom completion.
- **Engine mutation:** on success `assign_task` accrues `payAccruedCents` and fatigue via `recordOperatorHoursWorked`/`updateWorkerDay`, appends the task and the instruction audit (`tools/registry/labor.ts:1397`).
- **Scheduler / Night caller:** `dailyLaborCycle` and Night `updateWorkerDay` reconcile the whole day; `orderHours = 0` at Night to avoid double-counting (`labor-system.ts:756–758`).
- **Persisted state / invariants:** `taskAssignments`, `instructionAudits`, `workerSeams`, worker fatigue/pay; invariant checks on worker ids.
- **Observation / alert:** `CrewReadinessObservation.lastHoursWorked`, `hoursUsedToday`, `rampDaysRemaining`, `instructionQuality`/`vagueReasons` on task results; `get_action_capacity` publishes reserved chore hours.
- **Ledger / NAV:** chore pay accrues to wages-payable at Night, becomes a NAV liability until `pay_payroll`; no immediate cash movement.
- **Evidence class:** source-verified throughout.

## Findings

- **FW-04 (Low)** — explicit 1.25×/1.5× factors not on the assignment result. See `findings-and-fixes.md#FW-04`.
