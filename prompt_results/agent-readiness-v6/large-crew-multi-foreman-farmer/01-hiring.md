# Stage 1 — Hiring

Scope: `get_hire_market`, `hire_worker` (market index or explicit role/skill/wage/certifications),
`fire_worker`, onboarding ramp, surge pricing, morale/training, resignation risk, workers' comp; the
10-hand cap, duplicate worker ids, candidate-derived quality, wage bands and immediate ledger cost.

Evidence class for the whole stage: **source-verified** (no dispatcher probe).

## Evidence matrix

| Gate | Tool / action | Schema (provider, generated) | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Symbol |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_hire_market` | hand-written: `seasonPhase`, `season_phase`, `index`, `dry_run` | `order 47.2`, `phase '*'`, `readOnly`, `available: none` | `laborToolEntries` | none | — | reads `hireMarketPoolSize`/`hireMarketCandidate` | returns pool, `crewHint` | none | `src/farmbench/tools/registry/labor.ts:881`, `#hireMarketCandidate`, `#hireMarketPoolSize` |
| Exposed | `hire_worker` | generated: `role`, `skill`, `index`, `candidateIndex`, `hourly_wage_cents`, `shift_hours`, `reliability_score`, `no_show_prob`, `workers_comp`, `workersCompCovered`, `worker_id`, `escalation_contact`, `season_phase`, `cdl_exempt_miles`, `certifications`, `certs`, … | `order 47`, `phase M/A/E`, `available: externalLaborAllowed` | `hire_worker` invoke → `hireMarketCandidate` → `hiringCostCents` | builds `WorkerState`, appends via `hireWorker`, writes `workerSeams` row | `createLaborSystem` nightly pass | `state.labour.workers`, `state.workerSeams` (`reliabilityScore`, `noShowProb`, `workersCompCovered`), bounds in `FOUNDATION_BOUNDS.maxWorkerSeams = 32` | result echoes `marketSkill`, `marketReliabilityScore`, `marketWageAskCents`, `surgeMultiplier`, `onboardingDays`, `reliabilityScore`, `noShowProb`, `ignoredArgs` | `postLedgerEntry` debit `labor` / credit `cash` = `HIRING_COST_CENTS`; `finance.cashCents` mirrored | `src/farmbench/tools/registry/labor.ts:335`, `src/farmbench/engine/labour-management.ts#hiringCostCents`, `#hireSurgeMultiplier` |
| Exposed | `fire_worker` | generated (`worker_id`) | `order 49`, `phase M/A/E`, `available: none` | `fire_worker` invoke | sets `employed:false`; rolls `payAccruedCents` into `wagesPayableCents`, sets `lastSettledPayCents` | `createLaborSystem` stops paying a fired hand | `labour.workers[i].employed=false`; `assertOrgHierarchy` heals their reports to the owner | `finalPayCents` | no ledger post; the final paycheck remains a payable (`scoring.ts#outstandingObligationsCents`) | `src/farmbench/tools/registry/labor.ts:1064` |
| Exposed | `promote_worker` | generated (`worker_id`) | `order 47.1`, `phase M/A/E`, `available: none` | `promote_worker` invoke | `role: 'foreman'` | `canSupervise` now accepts them | `labour.workers[i].role` | `{ role:'foreman', canSupervise:true, enablingTool:'assign_report' }` | none | `src/farmbench/tools/registry/labor.ts:760`, `src/farmbench/engine/delegation.ts#canSupervise` |
| Exposed | `rest_worker` | generated (`worker_id`) | `order 47.05`, `available: employed workers exist` | `rest_worker` invoke | `timeOffDays = max(existing, ceil((fatigue-89)/12))` | `createLaborSystem` Night: `timeOffDays--`, `nightFatigueAfterRecovery` (-12 fatigue), morale +5 | `WorkerState.timeOffDays`; `workerAvailable` returns false while >0 | returns `timeOffDays`, `fatigue`, `enablingTool: delegate_work_order` | none | `src/farmbench/tools/registry/labor.ts:815`, `src/farmbench/engine/labor-system.ts:765` |
| Exposed | `set_worker_schedule` | generated (`worker_id`, `shift_hours`, `housing`, `escalation_contact`) | `order 48`, `M/A/E` | `set_worker_schedule` invoke | sets `shiftHours`, `timeOffDays`, `housing`, seam `escalationContact` | — | `WorkerState` | — | none | `src/farmbench/tools/registry/labor.ts:960` |

Regression risk carried by this stage: CRE6-05 (`set_worker_schedule` resets `timeOffDays` to 0).

## Trace — the hiring loop

1. **Discovery.** `get_hire_market` (read-only, phase `*`) calls `hireMarketPoolSize(seed, seasonPhase, weekIndex)`
   and `hireMarketCandidate(...)` for each slot and returns `index`, `skill`, `reliabilityScore`,
   `wageAskCents`, `hiringCostCents` (`src/farmbench/engine/labour-management.ts:628`, `:726`). Evidence: source-verified.
2. **Candidate derivation.** `hireMarketCandidate` draws skill from the `labor.market` stream at
   `(weekIndex, 'hire-candidate:<phase>', slot*3)` and reliability at `slot*3+1`; crunch phases skew low
   (`0.3..1.2` skill, `0.6..0.85` reliability), off-peak `0.5..1.7`, `0.68..0.98`; the wage ask is
   `hireMarketWageAskCents(1500 + skill*600, phase, reliability)`. The seed is `context.seed` =
   `session.run.seed` (`src/farmbench/runner/dispatcher.ts:1583`), so the pool is fixed-seed deterministic.
3. **Admission.** `hire_worker` is hidden when `externalLaborAllowed(state)` is false (`runConfig.allowExternalLabor === false`).
   `availableToolsForState` checks `tool.available(state)` and `isAgentAdmitted` (`src/farmbench/tools/registry.ts:1092`).
4. **Guards (in order, before any mutation).**
   - `requestedWorkerId === 'W-owner'` → `WORKER_ID_RESERVED`.
   - employed headcount `>= OWNER_SPAN_OF_CONTROL` (10) → `HEADCOUNT_EXCEEDED { max: 10 }`.
   - `role` outside `operator|field|livestock|logistics|foreman` → `VALIDATION_ERROR`.
   - skill clamped to `min(requestedSkill, marketSkillCeiling)` then range-checked `[0.3, 2]` → `VALIDATION_ERROR`;
     `marketSkillCeiling` is the best candidate skill of this week's pool (so a bare hire defaults to the
     pool ceiling, a named `index` binds that candidate's skill).
   - wage band from `context.catalog.labour.wage_bands` via `ROLE_WAGE_BAND` (`operator`/`foreman`→`machinery`);
     missing band → `CATALOG_REQUIRED`; out-of-band → `WAGE_OUT_OF_BAND` with `{min,max,role,band}`.
   - `shiftHours` in `(0, 12]` else `VALIDATION_ERROR`.
   - non-empty `certifications`/`certs` array → `VALIDATION_ERROR` (`certifications cannot be declared at hire`).
   - `reliabilityScore` in `[0.6, 0.98]`; a named candidate caps it (a caller can lower but not raise it);
     `noShowProb` is discarded and recomputed as `1 - reliabilityScore`, echoed in `ignoredArgs`.
   - `cdlExemptMiles` discarded and echoed (published `FARM_CDL_EXEMPT_MILES` is the authority).
   - `seasonPhase` is discarded: `onboardingPhaseForDay(state.clock.day)` is the authority, echoed as `ignoredArgs`.
   - `cashCents < HIRING_COST_CENTS` → `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`.
   - duplicate id → `DUPLICATE_WORKER`.
5. **Immediate cost.** `postLedgerEntry(..., debit labor / credit cash, HIRING_COST_CENTS)` then
   `finance.cashCents = state.finance.cashCents - HIRING_COST_CENTS` (`registry/labor.ts:655-706`).
   `hiringCostCents` = `round(5000 * surge * reliabilityUpcharge)`; `surge` from `HIRE_SURGE_MULTIPLIERS`
   (1 off-peak; peak phases apply the low-reliability upcharge). Evidence: source-verified arithmetic.
6. **Onboarding.** `onboardingRampDays(worker, phase)` (`src/farmbench/engine/labour-ramp.ts:55`) is echoed
   and consumed by `capacityResourcesForState` through `onboardingHoursFactorForWorker`, so a new hand adds
   less than a full crew-hour factor until the ramp finishes (`capacity.ts:362-378`).
7. **Morale, training, resignation.** `moraleBand` / `resignationRisk` live in
   `src/farmbench/engine/crew-morale.ts` (16 lines) and are re-exported from `labour-management.ts`
   (`machinery-labor.md` points at `crew-morale.ts#resignationRisk` — the current owner). `createLaborSystem`
   applies a seeded quit roll only when `morale <= QUIT_MORALE_FLOOR`, using
   `max(QUIT_PROBABILITY, resignationRisk(fatigue, payrollOverdue))` (`labor-system.ts:920-950`).
   Training: `laborTrainingToolEntries` / `trainWorker` (+0.1 skill, `TRAINING_COST_CENTS`).
8. **Workers' comp.** Covered flag stored on the seam (`hire_worker.workersComp` default `true`).
   `workersCompPremiumCents` is charged by `pay_payroll`; `workersCompClaimCents` +
   `workersCompFarmCostCents` price the Night injury claim (covered = 5,000c deductible).
9. **Observation.** `buildObservation` publishes `crewHired` and `crewHint` (`observe.ts:6040`), the
   per-hand `CrewReadinessObservation` block (`observe.ts:2589`) with `skill`, `fatigue`,
   `resignationRisk`, `hourlyWageCents`, `noShowProb`, `rampDaysRemaining`, `specialty`, `spanLimit`, and
   `payrollOverdueDays`.
10. **NAV.** Hiring posts cash only (no capitalised asset). Unpaid wages, withheld escrow and the payroll
    penalties are liabilities in `outstandingObligationsCents` (`scoring.ts:1676`).

## Stage verdict

**Functional (source-verified).** The 10-hand cap, reserved owner id, duplicate-id guard, candidate-derived
skill/reliability, wage-band bounds, surge/onboarding pricing and immediate ledger cost all exist and are
enforced before mutation. The remaining friction is CRE6-05 (mild) and the schema cosmetics noted in
[verification.md](verification.md).
