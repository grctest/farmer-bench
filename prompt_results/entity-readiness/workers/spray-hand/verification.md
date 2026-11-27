# Verification — Spray hand (source-only)

## Method
Adopted the persona described in the audit prompt and read the cited non-test `lat.md/` docs plus root `README.md`/`CHANGELOG.md`, then re-derived reality directly from `src/farmbench/**`. No public-dispatcher probe, `bun test`, check chain or live model provider was run (no operator authorization); dispatcher success is **not runtime-probed**. Seed/ruleset/opening scenario/horizon: not applicable (no runtime evidence used).

## Evidence classes
- **source-verified** — all material claims, traced to `file:line` symbols.
- **committed-artifact** — NAV/scoring role notes from dated design docs, not proof of today's runtime.
- **historical** — prior 2025-11 audit artifacts, used only to spot stale claims.
- **runtime-probed** — none.

## Verified symbols (shared labour/subsystem surface)
`laborToolEntries`, `laborPayrollToolEntries`, `laborPerformanceToolEntries`, `workforceToolEntries`, `delegationToolEntries` (all registered once); `WorkerState`, `workerAvailable`, `updateWorkerDay`, `fatigueGainForHours`, `settleWorkerPay` (`engine/labor.ts`); `createLaborSystem`, private `rollInjury`, private `runNightDomainPasses` (`engine/labor-system.ts`); `ONBOARDING_RAMP_DAYS=14`, `FIELD_WORK_MIN_SKILL=0.5`, `ONBOARDING_HOURS_MULTIPLIER=1.25` (`engine/labour-ramp.ts`); `hireWorker`, `hireMarketCandidate`, `trainWorker`, `payrollPenaltyCents`, `workersCompPremiumCents`, `ROLE_WAGE_BAND` (`engine/labour-management.ts`); `WORKER_SPECIALTIES`, `CERT_EXAM_IDS`, `attemptCertification`, `setWorkerSpecialty`, `setStandingDuty`, `workerSkillFactor`, `PPE`-adjacent certification logic (`engine/workforce.ts`); `TASK_KIND_SPECS`, `noShowProbFor`, `reliabilityScoreFor`, `FARM_CDL_EXEMPT_MILES`, `cdlGateForHaul` (`engine/task-assignments.ts`); `capacityResourcesForState` (`engine/scheduler/capacity.ts`); `SPECIALTY_FOR_OPERATION`, `SPRAY_REQUIRED_CERTIFICATION`, `WPS_REQUIRED_CERTIFICATION`, `operatorQualifiedForOperation` (`engine/scheduler/index.ts`); `delegateWorkOrder`, `verifyTask`, `FOREMAN_TASK_ALLOWLIST`, `FOREMAN_BLOCKED_OPERATIONS`, `ORG_OWNER_ID` (`engine/delegation.ts`); `moraleBand`, `resignationRisk` (`engine/crew-morale.ts`); `workerPerformanceTier`, `coachWorker`, `warnWorker`, `setAutonomyPolicy` (`engine/worker-performance.ts`); `PPE_PROFILES`, `LABOUR_FILING_IDS` (`engine/labour-compliance.ts`); `heatInjuryFactor` (`engine/safety-system.ts`); `buildObservation` (`engine/observe.ts`), `runTick` (`engine/tick.ts`), `postLedgerEntry` (`engine/ledger.ts`), `scoreFarmRun` (`engine/scoring.ts`), `assertStateInvariants` (`engine/state/invariants.ts`).

## Stale / absent symbols
- `src/farmbench/engine/labor-management.ts` (American spelling) does not exist; the live hiring authority is the British-spelling `labour-management.ts` plus the `hire_worker` tool handler. Old citations are documentation drift.
The old `labor-management.ts` citation is retained as SH-01 and verified as documentation drift; the British-spelling module is the live hiring authority.

## Overall verdict
**Partially functional.** Technical support: **partial in source (runtime unprobed)**. Economic result (separate): **not established by source-only audit**.
