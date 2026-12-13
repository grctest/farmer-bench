# Verification - flower seasonal-labor farmer

## Method

- Source-first against current `src/farmbench` and non-test `lat.md/` plus root README/CHANGELOG.
- Every prompt-cited symbol resolved before use: `hireWorker`, `seasonalCrewDemand`, `isPeakHirePhase`, `hireMarketPoolSize`, `hireSurgeMultiplier`, `hiringCostCents`, `onboardingHoursFactorForWorker`, `ONBOARDING_PEAK_PHASES`, `workerSkillFactor`, `setStandingDuty`, `reserveHoursForState`, `createLaborSystem`, `runScheduler`, `bindRunnableCropWorkOrder`, `applyCropWorkOrderCompletion`, `trainWorker`, `performanceScore`, `advanceWorkerPerformanceNight`, `moraleBand`, `resignationRisk`, `evaluateWorkSafety`, `safetyHazardRate`, `ppeStatus`, `ppeHazardFactor`, `advanceLabourComplianceNight`, `rollInjury`, `payrollDepositCents`, `payrollPenaltyCents`, `workersCompFarmCostCents`, `directCapacityRemaining`, `buyerStandingBlock`, `settledLotPriceCents`, `domainObservationAlerts`, `crewPayRampProjection`, `postLedgerEntry`, `scoreFarmRun`, `assertStandingDutiesState`, `MAX_SPEND_AUTHORITY_CENTS` - all present.
- Fixed context: seed 1, `standard` ruleset, default opening scenario, 365-day horizon.
- No dispatcher probe, no tests, no check chain, no live provider. Runtime behavior is **not re-probed**.

## Evidence classes

source-verified (current code); committed-artifact (none used); runtime-probed (none); historical (prompt leads).

## Sources read

- `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, `lat.md/flowers.md`, root `README.md`.
- Source: `labour-management.ts`, `labour-ramp.ts`, `workforce.ts`, `labor.ts`, `labor-system.ts`, `scheduler/capacity.ts`, `worker-performance.ts`, `crew-morale.ts`, `safety.ts`, `labour-compliance.ts`, `care.ts`, `direct-channels.ts`, `crop-completion.ts`.

## Limits and notes

- SL-05 reproduces at its current owner: `setStandingDuty` accepts only `CARE_TASKS`. SL-04 is confirmed resolved (flower cut posts a real labour line).
- Prompt-named map docs (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`) are absent from the current tree; recorded as an index gap.
- No EIO environment failures occurred.
