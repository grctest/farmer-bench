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

## Enhancement pass

Source-only re-verification (no dispatcher probe, no model provider, no `bun test`, no lat CLI).

- **Re-verified:** FL-01 (`workforce.ts:302,310`; `care.ts:22-39`), FL-03 (`labour-management.ts:104-111,608-616`).
- **Corrected:** FL-02 - flower entries already exist in `HAND_HARVEST_LABOUR` (`capacity.ts:180-193`) and the cut charge is not skill-scaled (`crop-completion.ts:1527-1529,1601-1603`; skill only at `crop-completion-harvest.ts:1266`); FL-04 - the flower heat grade branch exists (`timing-curves.ts:682-695`, `crop-zones.ts:1507-1509`, `flower-quality.ts:55-78`).
- **New:** NEW-01 - `flowerCutPostingKey` is `crop:year:cut` (`labor.ts:210-216`), so a second stand of the same crop/cut/year reuses the first posting and skips the flower posting's hours, pay, PPE and shift-cap check (`labor.ts:243-245`; caller `crop-completion.ts:1520-1526`; generic operator hours are still recorded by `scheduler/index.ts:1449-1459`).
- **Stage corrections:** stage 3 (Effective row), stage 4 (Effective row, notes, verdict -> partially functional), stage 7 (Effective row), stage 8 (FL-04 line).
- **Could not verify:** runtime behaviour and economics; no run authorized.
- **Grep/read queries used:** `setStandingDuty|isCareTask|CARE_TASKS`; `workerSkillFactor`; `flowerCutHoursValueFactor|flowerCutHoursForAcres`; `postFlowerCutLabour|flowerCutPostingKey`; `floweringHotDays`; `FLOWERING_HEAT_RULES|floweringHeatGroup`; `packagingState`; reads of `labor.ts:150-314`, `crop-completion.ts:1420-1669`, `crop-completion-harvest.ts:1235-1314`, `workforce.ts:285-374`, `care.ts:1-60`, `capacity.ts:180-239`, `labour-management.ts:90-139,595-654`, `timing-curves.ts:660-719`, `crop-zones.ts:1480-1529`, `flower-quality.ts:30-209`, `lat.md/flowers.md`, `lat.md/machinery-labor.md`.
- **Evidence classes:** source-verified for every re-check; no committed-artifact or runtime-probed claim added.
