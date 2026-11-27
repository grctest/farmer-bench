# Stage 7 — Safety, PPE and health

**Stage verdict: Partially functional.** Injury rolls, PPE discounts and safety-cert effects are live at Night and remove availability; the advertised no-show/injury failure of *work-order* operator attendance is not wired, and cold starts alter breakdown odds rather than delaying the first job.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate |
|---|---|---|---|
| `rollInjury` injures an operator; `workerAvailable` gates injured out | `labor-system.ts#rollInjury:110-167,777-812`; `labor.ts#workerAvailable:191-198` | source-verified | Effective pass |
| PPE lowers injury hazard | `labour-compliance.ts#ppeStatus`, `#buyPPE`; `labor-system.ts:120-146` | source-verified | Effective pass |
| Fatigue raises injury severity and ergonomic rate | `labor-system.ts:122-128,144-146`; `safety.ts#safetyHazardRate:19` | source-verified | Effective pass |
| Spray cert gate precedes spray binding | `registry-work-order-activation.ts:216-252`; `scheduler/index.ts:286-292` | source-verified | Effective pass |
| No-show probability drives real absence | `task-assignments.ts#rollTaskAttendance:479-515`, `#noShowProbFor:394-401`; callers only `planChore:760` and `advanceStandingDuties:321-328` | source-verified | **Work-order gap** (EO-03) |
| Cold start increases breakdown probability; calibration changes efficacy | `machinery-system.ts:181-252,615-699`; `observe.ts:1433-1441` | source-verified | Partial (EO-10) |
| Injured/exhausted operator does not silently complete work | `labor-system.ts:735`; `scheduler/index.ts:481-547` | source-verified | Executed pass |

## Full end-to-end trace

**Public tool / action + exact schema.** `buy_ppe`, `get_labour_compliance_status`, `assign_task`, `activate_work_order`, `delegate_work_order`, `rest_until_fit` (owner-only), `get_observation`. Schemas generated from per-tool fallback keys (`buy_ppe` includes `quantity`/`ppeType` aliases via common keys).

**Registration / availability predicate.** `complianceToolEntries` and labor/delegation entries spread once into `TOOL_REGISTRY` (`registry.ts:158,170-174`); `rest_until_fit.available` returns true only while the owner is unavailable (`tools/registry/labor.ts:495-499`).

**Handler.** `createLaborSystem.run` nightly worker loop derives `approxDayHours` from accrued pay and wage (`labor-system.ts:768-771`), calls `rollInjury` with heat factor and PPE/cert status (`labor-system.ts:775-812`), and posts a workers-comp claim where covered (`labor-system.ts:900-964`). `assign_task.invoke` rolls attendance through `planChore` (`tools/registry/labor.ts:851`; `task-assignments.ts:760-766`).

**Engine mutation.** Injury stored on `WorkerState.injury` with `daysRemaining`, severity 2/4 days (`labor-system.ts:727-733,789-811`); injury decrements each Night; comp claim posts to `insurance`/`cash`. `no_show` writes the task as `no_show` with morale cost and zero completion (`task-assignments.ts:768-797`).

**Scheduler / Night caller.** Night `runNightDomainPasses` runs `advanceIncidentsNight` and `advanceWorkWindowNight` (`labor-system.ts:594,601`); `advanceStandingDuties` inside `advanceDelegationNight` rolls duty attendance, and `rollWorkerReliabilityNight` folds it into reliability/no-show (`task-assignments.ts:437-473`).

**Persisted state + invariants.** `WorkerState.injury`, `.fatigue`, seam `noShowProb`/`reliabilityScore`/`workersCompCovered`; `assertWorkerSeams` bounds seam values (`invariants-foundation.ts:386-442`). No invariant validates injury day bounds (EO-11).

**Observation / alert.** `WORKER_INJURY`, `WORKER_COMP_CLAIM`, `WORKER_QUIT` notices (`labor-system.ts:792-799,953-962,837-844`); `readiness.crew[].fatigue/qualifications`; `workOrders[].operatorQualified`. No alert for "operator did not show" on a work order, because that roll does not occur (EO-03).

**Ledger / NAV settlement.** Comp claim posts `insurance` debit / `cash` credit for the employer's share only (`workersCompFarmCostCents`, `labor-system.ts:925-951`); costs reduce cash and NAV. No-show has no work-order cash reversal (EO-03).

**Exact source symbols.** `labor-system.ts#rollInjury:110`, injury hook `:763-812`, comp posting `:920-964`; `labor.ts#workerAvailable:191`; `task-assignments.ts#rollTaskAttendance:479`, `#noShowProbFor:394`, `#planChore:673`; `workforce.ts#advanceStandingDuties:302`; `machinery-system.ts` cold-start/calibration passes; `safety.ts#evaluateWorkSafety:70`.

**Evidence class:** source-verified; no runtime probe.

## Findings raised

EO-03 (High), EO-04 (Medium), EO-10 (Low). See `findings-and-fixes.md`.
