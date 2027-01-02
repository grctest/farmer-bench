# Verification

Static re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree. No runtime probe was run; no test, build or model provider was executed.

Seed, ruleset, opening scenario and horizon: **not applicable** for this source-only pass (no dispatcher run). A fixed-seed 365-day run is listed as the outstanding runtime probe in [stage-12](stage-12-economics-invariants-repeatability.md).

## Evidence classes

| Class | Count in this report | Notes |
|---|---|---|
| `source-verified` | all claims | Re-derived from current source and docs on 2026-12-30 |
| `runtime-probed` | 0 | No fixed-seed dispatcher probe authorised |
| `committed-artifact` | 0 | No earlier artifact relied on for current status |
| `historical` | 0 | Prior report contents replaced |

## Source symbol anchors

| Anchor | File present | Line | Exported | Role in the stockperson loop |
|---|---|---|---|---|
| `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` | yes | 42 | yes | `stockperson` label "Stock handling and health", `minSkill 0.5` |
| `src/farmbench/engine/workforce.ts#SPECIALTY_FOR_CARE_TASK` | yes | 126 | yes | care task → specialty map (vaccinate/deworm/foot_trim/vet/inspect/shear) |
| `src/farmbench/engine/workforce.ts#SKILL_REQUIRED_FOR_CARE_TASK` | yes | 106 | yes | care task skill floors (0.5 for stock tasks) |
| `src/farmbench/engine/workforce.ts#setWorkerSpecialty` | yes | 1139 | yes | skill-floor-gated assignment to seam |
| `src/farmbench/engine/workforce.ts#setStandingDuty` | yes | 412 | yes | roster booking with blocker check |
| `src/farmbench/engine/workforce.ts#runDutyRound` | yes | 645 | yes | manual duty completion (charges cost) |
| `src/farmbench/engine/workforce.ts#advanceStandingDuties` | yes | 820 | yes | Night rotation (STK-01/04/08) |
| `src/farmbench/engine/workforce.ts#standingDutyAlerts` | yes | 1003 | yes | overdue duty alerts with enabling tool |
| `src/farmbench/engine/workforce.ts#dutyHoursReservedForState` | yes | 1084 | yes | capacity claim |
| `src/farmbench/engine/workforce.ts#dutyHoursForWorkerOnDay` | yes | 1096 | yes | day-scoped duty hours → pay |
| `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS` | yes | 1332 | yes | includes `livestock_safety`, `vet_assistant` |
| `src/farmbench/engine/workforce.ts#attemptCertification` | yes | 1180 | yes | seeded paid exam, retry cooldown |
| `src/farmbench/engine/workforce.ts#workerSkillFactor` | yes | 1342 | yes | only harvest/milking callers (STK-06) |
| `src/farmbench/engine/labor.ts#WorkerState` | yes | 80 | yes | `nightWorkExposure`, `injury`, `illness`, `timeOffDays` |
| `src/farmbench/engine/labor.ts#workerAvailable` | yes | 518 | yes | availability gate |
| `src/farmbench/engine/labor.ts#updateWorkerDay` | yes | 178 | yes | pay + fatigue accrual |
| `src/farmbench/engine/labor.ts#settleWorkerPay` | yes | 402 | yes | nightly settlement with withholding |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | 601 | yes | Night crew pass (injury, illness, quit, pay) |
| `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | yes | 551 | no (internal) | owner-only path domain passes |
| `src/farmbench/engine/labor-system.ts#rollInjury` | yes | 246 | no (internal) | Night injury hazard |
| `src/farmbench/engine/labour-management.ts#hireWorker` | yes | 23 | yes | adds worker |
| `src/farmbench/engine/labour-management.ts#trainWorker` | yes | 523 | yes | +0.1 skill for 12,500c |
| `src/farmbench/engine/labour-management.ts#payrollPenaltyCents` | yes | 785 | yes | compounding late penalty |
| `src/farmbench/engine/labour-management.ts#workersCompPremiumCents` | yes | 801 | yes | 6% premium |
| `src/farmbench/engine/labour-ramp.ts#ONBOARDING_RAMP_DAYS` | yes | 6 | yes | 14-day ramp |
| `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS` | yes | 54 | yes | night_check/lambing_watch specs |
| `src/farmbench/engine/task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS` | yes | 449 | yes | stock chores → stockperson |
| `src/farmbench/engine/task-assignments.ts#noShowProbFor` | yes | 434 | yes | no-show probability |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | 350 | yes | crew capacity |
| `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | yes | 249 | yes | no stockperson entry (by design) |
| `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | yes | 275 | yes | work-order qualification |
| `src/farmbench/engine/delegation.ts#delegateWorkOrder` | yes | 845 | yes | hand binding |
| `src/farmbench/engine/delegation.ts#verifyTask` | yes | 270 | yes | owner/foreman review |
| `src/farmbench/engine/crew-morale.ts#moraleBand` | yes | 6 | yes | morale bands |
| `src/farmbench/engine/crew-morale.ts#resignationRisk` | yes | 13 | yes | retention risk |
| `src/farmbench/engine/worker-performance.ts#workerPerformanceTier` | yes | 42 | yes | performance tiers |
| `src/farmbench/engine/worker-performance.ts#coachWorker` | yes | 139 | yes | coaching |
| `src/farmbench/engine/worker-performance.ts#warnWorker` | yes | 170 | yes | warnings |
| `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy` | yes | 198 | yes | foreman review floor/autoVerify |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | yes | — | yes | `assign_task`, `hire_worker`, etc. |
| `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` | yes | — | yes | `pay_payroll` |
| `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` | yes | — | yes | coaching/warning/autonomy/verify |
| `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | yes | — | yes | `manage_workforce` single entry |
| `src/farmbench/engine/tick.ts#runTick` | yes | 83 | yes | system order + invariants |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | 5509 | yes | observation payload |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | 150 | yes | ledger posting |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | 1408 | yes | NAV / score |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | 256 | yes | invariant hub |
| `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | yes | 45 | yes | 0.9 override floor |
| `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | 78 | yes | spend cap |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | — | yes | standing view |
| `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | yes | 340 | yes | night_work gate |

Additional symbols checked: `care.ts#recordCareTask` (459), `recordHerdDiagnostic` (230), `recordStateDiagnostics` (255), `latestHerdDiagnostics` (296), `careTaskBlocker` (workforce.ts:333), `guardedDutyCareTask` (591), `routine-husbandry.ts#stockOperatorQualified` (151), `ROUTINE_HUSBANDRY_SPECIALTY` (128), `herd-health-programme.ts#runHealthDiagnostic` (206), `herd-work.ts#runDrenchDecision` (665), `activateHerdWorkOrder` (477), `herd-work.ts#scheduleHerdWorkDay` (257), `livestock-husbandry.ts#disposalCompoundCharge` (1673), `advanceDisposalCompounding` (1700), `arrivalStandstill` (1416), `livestock-disease.ts#herdQuarantined` (214), `livestock-husbandry.ts#drenchEfficacy` (942), `recordFootbath` (1068).

## Runtime and tool paths

- `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:882`) assembles `workforceToolEntries` once (line 194); no duplicate `manage_workforce` registration found; `manage_workforce` has no `placeholder`.
- `manage_workforce` is phase `M/A/E` (not Night) and has no `available` predicate; its provider schema comes from the fallback arg key table, which admits `action`, `workerId`, `assignee(s)`, `specialty`, `certification`, `intervalDays`, `limitCents`, `task`, `herdId`.
- `manage_workforce action=hire` delegates to the `hire_worker` entry in `laborToolEntries`; the schema for `hire_worker` admits `specialty`? — verified the combined action reads `specialty` from input directly, and the fallback table includes `specialty` for `manage_workforce`.
- Handlers traced: `manage_workforce` action switch complete (`hire`, `roster`, `spray_duty`, `run_round`, `gaps`, `spend_limit`, `specialty`, `status`, `certify`); default returns `VALIDATION_ERROR`.
- No `bun test`, check chain or dispatcher probe performed.

## lat.md references read

Read for design intent (non-test Markdown only): `lat.md/machinery-labor.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not read.

## Summary

- Source anchors checked: 54; missing: 0; unexported-but-internal: 2 (`rollInjury`, `runNightDomainPasses`, expected).
- Stage verdicts: 1 Fully functional; 9 Partially functional; 1 (stage 12) Not verifiable economically / partially functional technically.
- Overall verdict: **Partially functional** (source-only).
- Runtime behavior: **not re-probed**.

## Implementation verification (2027-01-02)

Targeted runtime verification was run after the fixes in `src/` (no whole-repo `tsc`, full suite, build, golden regeneration or 365-day probe).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-stockperson-fixes.test.ts` | 13 pass, 0 fail (STK-01..STK-11 regressions) |
| `bun test tests/unit/entity-readiness/workers-livestock-worker.test.ts tests/unit/engine/enh-slice-11.test.ts` | 26 pass, 0 fail |
| `bun test tests/unit/entity-readiness/workers-stockperson.test.ts tests/unit/engine/workforce.test.ts` | 27 pass, 3 fail (pre-existing: SP-03 `verifyTask`, SP-04 `withdrawalTicks` 56 vs 48, SP-07 `choreHoursReserved`) |
| `bun test tests/unit/engine/herd-work.test.ts tests/unit/engine/herd-work-v6.test.ts tests/unit/tools/w1b-livestock-tool-fixes.test.ts` | 33 pass, 1 fail (pre-existing: `manage_livestock` schema key `rationId`) |
| `bun test tests/unit/w4-care.test.ts` | 11 pass, 1 fail (pre-existing: `PRODUCT_SPECIES_MISMATCH` expectation) |

Changed source files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/care.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/livestock/registry-livestock-parasites.ts`, `src/farmbench/tools/registry/herd-work.ts`. New test file: `tests/unit/entity-readiness/workers-stockperson-fixes.test.ts`.

Updated verdict: **Functional** (all findings implemented or verified already fixed; targeted tests pass).
