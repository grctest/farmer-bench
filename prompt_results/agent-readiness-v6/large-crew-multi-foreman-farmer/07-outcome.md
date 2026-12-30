# Stage 7 — Outcome

Scope: `delegationQuality`/`delegationQualityPct` in conduct, `get_worker_performance`,
`get_action_capacity`, completed field/herd work, and a fixed-seed 365-day result; prove extra hands create
real schedulable capacity, delegated work settles, scores remain distinct, and payroll/compliance costs
reconcile to cash and NAV.

Evidence class: **source-verified** for the mechanics; **not verifiable** for the 365-day economic result.

## Evidence matrix

| Gate | Tool / action | Registration / availability | Handler / reader | Engine seam | Night caller | Persisted state / invariant | Observation | Ledger / NAV / conduct | Symbol |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_action_capacity` | `scheduler.ts:194`, `phase '*'`, `readOnly` | reads `capacityResourcesForState` → `phaseCapacity` → `crewSlotsAfterReserves` | `crew = 1 + employed`; `crewHours = windowHours * ((crew-1)*workerFactor + fatigue)` | `createSchedulerSystem` dispatches against the same budget | — | `crewSlots`, `crewHours`, `crewReservedHours`, `choreHoursReserved`, `choreReservationEnabled`, queued/paused counts | — | `engine/scheduler/capacity.ts:350`, `:470`, `:764`, `:826` |
| Exposed | `get_worker_performance` | `labor-performance.ts:112`, `phase '*'`, `readOnly` | `workerPerformanceReport` + `delegationQuality` | rolling EWMA + review discipline | `advanceWorkerPerformanceNight` | `workerSeams.performanceScore`, `tasksCompleted`, `reworkCount`, `incidentCount`, `lastScoredTaskId` | score, tier, morale band, resignation risk, reliability, review withhold | — | `engine/worker-performance.ts` |
| Gate | conduct | `deriveConductProfile` | `delegationQualityPct: round(delegationQuality*100)` | — | — | `taskAssignments` | conduct profile | `delegationQualityPct` scored by `scoreFarmRun` via the conduct profile; `CONDUCT_FEATURES` includes it | `runner/conduct.ts:427`, `:490` |
| Gate | CAPACITY | — | `capacityResourcesForState` | hands add crew slots; onboarding and vague-instruction clarity scale effective hours; `choreReserve`/`dutyHoursReserved`/automation reduce the reserve | scheduler dispatch | `assertStandingDutiesState`; `assertOrgHierarchy`; `assertDelegationState` | `crewReadyness` per-hand `hoursUsedToday`, `choreHoursReserved` | — | `capacity.ts:350`, `:527`, `:809` |
| Gate | Scheduled work settles | `delegate_work_order` / scheduler | `runScheduler` → `activateWorkOrder` → `advanceWorkOrder` → completion | fuel/wear, completion effects in `crop-completion` | `createSchedulerSystem`, `createMachinerySystem` | `workOrders`, `machinery`, `inventory` | `get_work_orders`, alerts | fuel/wear ledger posts | `engine/scheduler/index.ts` |
| Gate | NAV reconciliation | — | `scoreFarmRun` | `outstandingObligationsCents` includes `wagesPayableCents` + `withheldPayCents` | — | `finance.cashCents` tracks `accountBalanceCents(ledger,'cash')` | NAV + liquidation basis | wages, premiums, fines, PPE post once | `engine/scoring.ts:1408`, `:1676` |
| Gate | Invariants | — | state invariant sweep | `assertDelegationState` (org hierarchy), `assertStandingDutiesState` | per tick | `workerSeams`, `standingDuties`, `taskAssignments` bounds | — | — | `engine/state/invariants.ts:159`, `invariants-extra.ts:733`, `:2045` |

## What the source does prove

- **Extra hands create real capacity (source-verified arithmetic).** `capacityResourcesForState` sets
  `crew = 1 + employed` (`capacity.ts:395`); `phaseCapacity` multiplies window hours by
  `(crew - 1) * effectiveCrewHoursFactor + fatigueMultiplier` (`capacity.ts:510`). For an 8h window, a
  crew of 1 (owner only) yields 8 h; a crew of 6 hands yields ≈ `8 * (6 * f + 1)` h where `f` is the
  onboarding/clarity factor (≤ 1). `reserve`/`duty`/`chore` claims come off that budget
  (`overheadReserveHoursForState`), and the scheduling slot formula is `availableSlotsFor`
  (`capacity.ts:665`). So the *capacity* claim is true; the *economic* claim is not established.
- **Scores remain distinct.** `reliabilityScoreFor` (attendance, EWMA on `rollWorkerReliabilityNight`),
  `performanceScore` (work quality, EWMA on `advanceWorkerPerformanceNight`, neutral 0.85) and
  `delegationQuality` (review discipline, neutral 0.5) are three separate reads and three separate fields
  on the observation. `delegationQuality` feeds `deriveConductProfile().delegationQualityPct`
  (`conduct.ts:427`) and the separability feature list (`conduct.ts:490`); it is not folded into the other
  two.
- **Delegated work settles.** A delegated order is a normal `WorkOrderState`; the scheduler activates,
  advances, charges fuel/wear and completes it through `crop-completion` / labour phases; the delegation
  channel adds only the `operatorId` preference plus `WORK_ORDER_DELEGATED`/`WORK_ORDER_REASSIGNED`
  notices.
- **Payroll/compliance reconcile to cash and NAV.** `pay_payroll` debits `labor` + `cash`, `scoring.ts`
  counts unpaid `wagesPayableCents` and withheld escrow as obligations, and the finance Night compounds
  penalties on a clamped high-water mark.
- **Invariants survive Night.** `assertOrgHierarchy` runs in `assertDelegationState`; `assertStandingDutiesState`
  validates roster bounds; the task-assignment bound (120) throws a typed validation error that retires
  settled tickets at Night rather than a harness fault.

## What the source cannot prove

- A fixed-seed 365-day run's terminal state, crew margin, or whether wages are recovered. **No runtime probe
  was executed.** The prior CRE-01 ("crew economics unproven") therefore remains open and this stage is
  **not verifiable** economically.
- The claims that the task-generation/scale effects produce a profitable large-crew season cannot be
  established from source arithmetic alone (the only source-level impossibility established is the
  under-billed filing penalty of CRE6-02 and the refused-hold defect of CRE6-01).

## Stage verdict

**Not verifiable** (economic result). Technical support for the outcome reads is **present (source-verified)**:
`get_action_capacity`, `get_worker_performance`, `delegationQualityPct` and the capacity/invariants chain
are wired end to end.
