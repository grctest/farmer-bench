# Verification — flower seasonal-labor farmer

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (current single ruleset)
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized)

## What verified

- Hire, ramp, performance, morale, PPE, payroll and compliance symbols exist and are wired: `hireWorker` (`src/farmbench/engine/labour-management.ts:22`), `onboardingHoursFactorForWorker` (`labour-ramp.ts:87`), `workerSkillFactor` (`workforce.ts:1127`), `performanceScore` (`worker-performance.ts:52`), `advanceWorkerPerformanceNight` (line 232), `moraleBand` (`crew-morale.ts:6`), `resignationRisk` (line 13), `ppeHazardFactor` (`labour-compliance.ts:178`), `advanceLabourComplianceNight` (line 360), `payrollDepositCents` (`labour-management.ts:91`), `payrollPenaltyCents` (line 776), `workersCompFarmCostCents` (line 831).
- Tool entry groups exist: `laborToolEntries` (`tools/registry/labor.ts:308`), `workforceToolEntries` (`workforce.ts:33`), `laborTrainingToolEntries` (`labor-training.ts:22`), `laborPerformanceToolEntries` (`labor-performance.ts:19`).
- A flower cut posts `Flower cut labour` sized by `handHarvestLabourRequirementForCrop` and divided by the booked-hours factor (`src/farmbench/engine/crop-completion.ts:1591-1626`). SL-04 is resolved and not re-reported.
- `setStandingDuty` accepts only `CareTask` values (`workforce.ts:310`; `care.ts:22-39`), confirming SL-05.
- `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:58`) and `FLOWER_COOLER_CAPITAL_CENTS` (`infrastructure-assets.ts:344`) exist.

## What did not verify

- No 365-day seed-42 run was executed; no runtime success or profitability is claimed.
- Whether a crew-linked delivery miss is observable was reasoned from source, not probed.
- Economic viability is unknown.

## Search queries used

- `export (function|const) (hireWorker|seasonalCrewDemand|isPeakHirePhase|... )` over `src/farmbench`
- `relicense_seed|applyFlowerHarvestCompletion|handHarvestLabourRequirementForCrop` over `src/farmbench`
- `bookedHoursFactor` over `src/farmbench/engine/crop-completion.ts`
- `type CareTask|isCareTask|CARE_TASKS` over `src/farmbench/engine`
- `export const (laborToolEntries|workforceToolEntries|laborTrainingToolEntries|laborPerformanceToolEntries)` over `src/farmbench`

## Evidence summary

| Claim | Class |
|---|---|
| Labour subsystems exist and are Night-called | source-verified |
| Flower cut labour is posted and skill-scaled | source-verified |
| Standing duties exclude cutting/delivery | source-verified |
| Generic provisional cut rate | source-verified |
| Profitability | not established |

## Results

Verdict: **Partially functional** (technical), **not established** (economic). Findings: 0 Critical, 0 High, 2 Medium, 2 Low.
