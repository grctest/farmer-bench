# Spray-hand verification

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- No dispatcher probe was run; runtime behaviour is **not re-probed**.

## What was verified (source-verified)
- `WORKER_SPECIALTIES.spray_hand` = "Crop-protection application", minSkill 0.6.
- `CERT_EXAM_IDS` contains `sprayer_applicator` and `wps_handler`; cost 6000¢, base pass 0.7,
  max attempts 12, 7-day cooldown, +0.1 skill on pass.
- `SPECIALTY_FOR_OPERATION.spray = 'spray_hand'`; both spray certifications required at bind and
  per-tick re-check.
- `TASK_KIND_SPECS.spray` requires both certifications.
- Label engine covers wind, drift, inversion, rainfast, temperature, max/annual rate, RUP, stage,
  crop labeling, stage window, plant-back, pollinator, buffer, PHI and REI.
- Drift risk → complaint → standing debit chain is wired (`community.ts`).
- PPE profiles, labour filing ids and heat injury have live callers.
- Equipment share/return tools exist (`share_equipment`, `return_equipment`).

## What could not be verified
- Runtime success of any dispatcher path.
- Economic viability of the spray-hand role.
- Persisted per-machine calibration state / cleanout record on the work order (not found).
- Explicit beekeeper-notification-before-spray tool (label pollinator gate only).

## Queries used (rg patterns via the grep tool)
- `SPECIALTY_FOR_OPERATION|SPRAY_REQUIRED_CERTIFICATION|WPS_REQUIRED_CERTIFICATION|operatorQualifiedForOperation`
- `PPE_PROFILES|LABOUR_FILING_IDS|heatInjuryFactor|sprayDriftDecision|driftComplaintRisk|recordNeighbourComplaint|adjustNeighbourStanding`
- `export (function|const) (PPE_PROFILES|LABOUR_FILING_IDS|heatInjuryFactor|ergonomicInjuryRate)`
- `export (function|const) (noShowProbFor|reliabilityScoreFor|TASK_KIND_SPECS|hireMarketCandidate|hireWorker|runNightDomainPasses|ORG_OWNER_ID)`

## Evidence-class summary
- source-verified: all numbered findings and the stage matrices above.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: none relied upon.

## Enhancement pass

Re-verified from current source (no runtime, no dispatcher probe, no lat CLI):

- SH-01: `attemptCertification` still divides by `WORKER_SPECIALTIES.machine_operator.minSkill` (`src/farmbench/engine/workforce.ts:1049-1051`) - **confirmed**.
- SH-02: only `labour-management.ts` exists (`hireWorker:22`, `trainWorker:514`, `hireMarketCandidate:717`) - **confirmed**.
- SH-03: `advanceSprayStandingDuties` (`src/farmbench/engine/workforce.ts:551-642`) still applies no chemistry; reached at Night via `advanceStandingDuties` (`:644-651`) from `src/farmbench/engine/delegation.ts:424` - **confirmed**.
- SH-04: `setStandingDuty` (`:302-372`) is care-task-only; spray uses `setSprayStandingDuty` (`:381-460`) - **confirmed**.
- NEW-01: `setSprayStandingDuty` checks availability with `CARE_TASK_SPECS.feed.hours` (0.5 h) instead of the spray task hours (2 h) and never applies the daily shift cap (`src/farmbench/engine/workforce.ts:421`, `src/farmbench/engine/labor.ts:452-463`, `:523-541`) - **new, Low**.

Queries/reads used: `WORKER_SPECIALTIES|CERT_EXAM_IDS|attemptCertification|setStandingDuty|setSprayStandingDuty|workerSkillFactor`, `advanceStandingDuties|advanceSprayStandingDuties`, `SPECIALTY_FOR_OPERATION|SPRAY_REQUIRED_CERTIFICATION|WPS_REQUIRED_CERTIFICATION|operatorQualifiedForOperation`, `TASK_KIND_SPECS|noShowProbFor|reliabilityScoreFor`, `workerAvailable|withinOperatorDailyShiftCap|updateWorkerDay|settleWorkerPay`, drift/community symbols; direct reads of the cited files.

Evidence-class summary (enhancement pass): source-verified 5 (4 confirmed + 1 new); corrected 0; invalidated 0; committed-artifact 0; runtime-probed 0; historical 0. Runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days would be the fixed setup if probed).
