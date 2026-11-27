# Stage 4 — Scheduling, capacity and duties

**Verdict:** Partially functional. Standing duties, night materialization and chore fatigue are real; capacity accounting and `setStandingDuty` do not budget BCS/FEC/footbath work, and there is no hired-worker `night_work` attribute.

## Evidence matrix

| Gate | Status | Claim | Evidence | Class |
|---|---|---|---|---|
| Exposed | Pass | `manage_workforce(action='roster'|'run_round'|'gaps')`, `assign_task`, `get_action_capacity` registered | `registry/workforce.ts:50-114`; `registry/labor.ts:728`; `registry/scheduler.ts` | source-verified |
| Reachable | Pass | Roster requires known workers and a valid `CareTask`; `assign_task` requires employed hand | `workforce.ts:192-210`; `registry/labor.ts:732-734` | source-verified |
| Executed | Pass | `setStandingDuty` books rotation; `advanceStandingDuties` materializes due duties at Night with seeded attendance | `workforce.ts:184-243,302-418`; `delegation.ts:241` | source-verified |
| Effective | Partial | Care ledger stamps on present duty; no-show/late reduce morale, reliability and pay; but BCS/FEC/footbath chores bypass capacity | `workforce.ts:329-399`; `capacity.ts:80-109`; SP-07 | source-verified |
| Observable + recoverable | Pass | `gaps`, `standingDutyAlerts`, `DUTY_NO_SHOW`/`DUTY_LATE` notices with unpaid cents | `registry/workforce.ts:97-114`; `workforce.ts:384-397,421-442` | source-verified |
| Settled + durable | Pass | Duty cost posts to care-expense account; completions bounded at 64 and persist | `workforce.ts:258-294,402-410` | source-verified |
| Repeatable + economical | Partial | Duties rebook by interval; hours not coupled to field capacity or sick-pay beyond the 1h default | `labor-system.ts:634-648,734-740` | source-verified |

## Full trace

**Public tool / action + exact schema.** `manage_workforce` `action='roster'` (`task|chore|duty`, `herdId|herd_id`, `assignees|workerId`, `intervalDays`), `run_round` (`dutyId`, `workerId`), `gaps` (`registry/workforce.ts:50-114`). Fallback keys cover all of these. `assign_task` includes stock tasks `night_check`, `lambing_watch`, `feeding_assist` (`registry/labor.ts:736-761`).

**Registration / availability predicate.** `workforceToolEntries` at `registry.ts:173`, `laborToolEntries` at `:170`, both once; no `available` predicate on `manage_workforce`; `assign_task` gated on employed hands (`registry/labor.ts:732-734`).

**Handler.** `roster` → `setStandingDuty` (`registry/workforce.ts:61-68`); `run_round` → `runDutyRound` (`:84`); `gaps` reads the seam. `assign_task` → `planChore` as stage 2.

**Engine mutation.** `setStandingDuty` validates `isCareTask`, workers and herd, builds `DUTY-<task>-<herdId|farm>` record, cap `MAX_STANDING_DUTIES=16` (`workforce.ts:184-243`). `runDutyRound` posts care cost, stamps `recordCareTask`, appends bounded completion (`:246-295`). `advanceStandingDuties` selects the assignee round-robin, rolls `rollTaskAttendance` with `noShowProbFor`, stamps care ledger only when not `no_show`, and on no-show/late reduces morale, reliability and `payAccruedCents` by day pay (`:302-418`). `assign_task` accrues `fatigueGain = effectiveHours*2` and pay (`registry/labor.ts:960-970`).

**Scheduler/Night caller.** `advanceDelegationNight` calls `advanceStandingDuties` (`delegation.ts:241`); the Night labour pass calls `advanceDelegationNight` (`labor-system.ts:591,678`) and then `runNightDomainPasses` (`:583-613,1070`), which also runs `advanceHerdWorkNight` (`:604`) and `advanceSpeciesChoresNight` (`:605`). `capacityResourcesForState` (`capacity.ts:80`) derives `crew = 1 + employed`, machines/trucks from the serviceable fleet — no chores or specialties.

**Persisted state + invariants.** `StandingDutiesState` on `extendedSystems` (`workforce.ts:105-116`); `assertStandingDutiesState` validates seam, interval and specialty enum (`invariants-extra.ts:1103-1132`).

**Observation / alert.** `standingDutyAlerts` (`workforce.ts:421`) feeds `observe-views.ts:2145`; notices carry unpaid cents and morale/reliability effects. `night_check`/`lambing_watch` chores record `resolveOwnerExposure(... kind: 'night_work', guarded ...)` (`registry/labor.ts:945-959`) — an **owner** exposure seam, not a hired-worker attribute (SP-11). Chore morale cost is negative for these two kinds (`task-assignments.ts:827-830`).

**Ledger / NAV settlement.** Care duty costs post through `CARE_EXPENSE_ACCOUNTS` (`workforce.ts:258-268`); duty no-show reduces accrued pay (`:360-383`) and Night settles remaining wages to `wagesPayableCents` (`labor-system.ts:865-869`). Herd care ledger state feeds welfare/health and thus `livestockNavValueCents` (`zone-observability.ts:304`).

**Exact source symbols.** `workforce.ts#setStandingDuty:184`, `#runDutyRound:246`, `#advanceStandingDuties:302`, `#standingDutyAlerts:421`, `#MAX_STANDING_DUTIES:79`, `#MAX_DUTY_COMPLETIONS:80`; `delegation.ts#advanceDelegationNight:237`; `labor-system.ts#runNightDomainPasses:583`, `#createLaborSystem:623`; `capacity.ts#capacityResourcesForState:80`; `task-assignments.ts#TASK_KIND_SPECS:40`, `#noShowProbFor:394`.

**Evidence class.** **source-verified**. No runtime probe: duty attendance outcomes are not claimed for any seed.

## Findings

`SP-07` (Medium): stock chores bypass capacity/fatigue coupling; `SP-11` (Low): `night_work` exposure is owner-scoped. See [findings-and-fixes.md](findings-and-fixes.md).
