# Stage 7 — Safety, PPE and health

**Verdict: Fully functional** [source-verified]. No runtime probe.

## Evidence matrix

| Gate / claim | Current source reality | Source symbol | Evidence class |
|---|---|---|---|
| `rollInjury` can injure the field worker | Night hazard roll keyed by worker id and phase coordinate; requires ≥6 h worked, `hoursWorked<8` still allows ergonomic strain; kinds `strain`/`sprain`/`...`; severity serious when uncertified and fatigue>60 | `labor-system.ts#rollInjury:245–296`, call at `:826–836` | source-verified |
| `workerAvailable` gates out injured workers | `injury === undefined && illness === undefined && timeOffDays<=0 && fatigue<90` | `labor.ts#workerAvailable:499–509` | source-verified |
| Fatigue interacts with injury risk | `ergonomicInjuryRate(hours, fatigue, ppeFactor, certified)` and `safetyIncidentRate(certified, 0.0002, fatigue, ppeFactor)` both use worker fatigue | `labor-system.ts:264–287` | source-verified |
| Injured worker's queued work recoverable | Scheduler pauses a bound order when the operator becomes injured/ill; `delegate_work_order`/`resume_work_order` reassign; `rest_worker` covers exhaustion | `labor-system.ts:585–614`; `scheduler/index.ts:306–322`; `observe-views.ts:4936` | source-verified |
| PPE/spray-adjacent gate real for field tasks | `ppeStatus(state).factor` feeds injury rates; spray chores require both `sprayer_applicator` and `wps_handler` plus `spray_hand`; REI entry blocked without a logged supervisor | `labor-system.ts:261–287`; `task-assignments.ts:987–1005`; `crop-operations.ts#reiEntryOutcome` | source-verified |
| Night recovery of 12 only for surviving workers | `nightFatigueAfterRecovery` applied inside `...(isNight && employed ? {...} : {})`; injury decrements `daysRemaining` at Night | `labor-system.ts:712–719,933–955` | source-verified |

## Complete trace

- **Public tool / action:** `rest_worker`, `set_worker_schedule`, `manage_workforce action=certify`, `assign_task` (spray/spray_guard), `delegate_work_order`; no PPE tool is caller-forged — the factor is state-derived (`ppeStatus`).
- **Registration / availability:** `rest_worker` available when an employed hand exists; workforce cert tools single-registered.
- **Handler / execution:** Night injury roll → notice `WORKER_INJURY` → comp-claim seam (`workersCompCovered`) → wage still payable; illness/`WORKER_ILLNESS` similarly.
- **Engine mutation:** `worker.injury`/`illness` with `daysRemaining`, `fatigue`, `nightWorkExposure`, comp claims, notices.
- **Scheduler / Night caller:** `createLaborSystem` Night pass is the sole injury roll site; `runNightDomainPasses` runs the comp-claim settlement and compliance pass.
- **Persisted state / invariants:** worker injury/illness stamps and days remaining; worker-id uniqueness; withholding invariant.
- **Observation / alert:** `CrewReadinessObservation.injury`, `fatigue`, `nightExposureCount`, `blockedCapabilities`/`alternatives`; worker-injury notice and paused-order reason.
- **Ledger / NAV:** comp premium from payroll and per-claim posting to insurance/cash; covered claims cost only the deductible (`labour-management.ts#workersCompFarmCostCents`).
- **Evidence class:** source-verified.

## Notes / findings

None. Safety incident rate, PPE factor and the injured-operator binding pause are all current-source facts.
