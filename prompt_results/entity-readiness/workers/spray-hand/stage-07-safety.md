# Stage 7 — Safety, PPE and health

## Scope

`PPE_PROFILES` define protective equipment for spray work; the work order checks/consumes it; `LABOUR_FILING_IDS` cover required filings; `heatInjuryFactor` raises injury risk; missing PPE / expired filing / heat injury change outcomes and are observable; worker health persists across Night.

## Stage verdict

**Functional** (source-verified) — with a note that PPE coverage is a single stock-line measure rather than per-hand allocation beyond the headcount cap, and filings are annual obligations rather than per-spray gates.

## Evidence matrix

| Layer | Detail | Source symbol | Evidence class |
|---|---|---|---|
| PPE profiles | `PPE_PROFILES` includes `applicator_respirator` (6,500¢, hazard 0.35), respirator, gloves, goggles, hearing, cut_gloves, fall_harness. `sprayPPEStocked` requires at least one coverable `applicator_respirator`. | `engine/labour-compliance.ts#PPE_PROFILES`, `sprayPPEStocked`, `usablePPEQuantity`, `ppeHazardFactor` | source-verified |
| Gate | Activation returns `PPE_REQUIRED` with `requiredPpe: 'applicator_respirator'`, `enablingTool: buy_ppe`; a caller `ppe` declaration is echoed in `ignoredArgs` and cannot satisfy it. Spray gate applies to owner too. | `tools/registry-work-order-activation.ts` lines 565–605 | source-verified |
| Buying | `buy_ppe` (via compliance tool registry) debits the ledger; `sprayPPEStocked` reads persisted stock. | `tools/registry/compliance.ts`; `engine/labour-compliance.ts#buyPPE` | source-verified |
| Filings | `LABOUR_FILING_IDS = ['minimum_wage_report','guest_worker_plan','pesticide_applicator_filing']`; due days 60/120/90 with daily penalties and caps; `advanceLabourComplianceNight` charges an annual liability once. | `engine/labour-compliance.ts#LABOUR_FILING_IDS`, `LABOUR_FILING_REQUIREMENTS`, `advanceLabourComplianceNight` | source-verified |
| Heat / injury | `HEAT_STRESS_TEMP_C = 32`; `heatInjuryFactor(tMaxC) = 1 + max(0, tMaxC-32)*0.08`; `rollInjury` uses it in the Night injury roll; `workerStrainExposure`/`ergonomicInjuryRate` feed `get_owner_status`/labour status advisory. | `engine/safety-system.ts#heatInjuryFactor`, `workerStrainExposure`; `engine/labor-system.ts` line 862 | source-verified |
| Health persistence | `WorkerState.injury` / `illness` with `daysRemaining`; `rollWorkerIllness` starts an absence; Night decrements and clears; injured/ill workers are `workerAvailable=false`. | `engine/labor.ts#workerAvailable`; `engine/labor-system.ts` Night worker loop | source-verified |
| Observation | PPE hazard factor and stock published by compliance status; injury/illness notices (`WORKER_INJURY`, `WORKER_ILLNESS`, `WORKER_QUIT`). | `engine/observe.ts`; `engine/labor-system.ts` notices | source-verified |

## Trace summary

A missing applicator respirator hard-blocks activation with a named purchase path; a caller `ppe` flag cannot substitute. Heat raises injury, injury/illness survive Night and revoke availability. Employment filings carry real penalties via the Night compliance pass.

## Findings referenced

- No stage-7 mechanic is an open defect; filing obligations are annual and not spray-specific by design.
