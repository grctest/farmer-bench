# Verification

## Fixed setup

Seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed**.

## What was verified

- Registered tools: `file_labour_compliance` (`compliance.ts:866`), `buy_ppe` (`:897`), `get_labour_compliance_status` (`:927`), `get_safety_status` (`observe.ts:1447`), `get_upcoming_obligations` (`finance.ts:947`), `pay_payroll` (`labor-payroll.ts:19`), `get_observation` (`observe.ts:315`).
- Engine symbols at current owners: `LABOUR_FILING_REQUIREMENTS`, `fileLabourFiling`, `advanceLabourComplianceNight`, `labourFollowUpPenaltyCents`, `PPE_PROFILES`, `buyPPE`, `ppeHazardFactor` (`labour-compliance.ts`); `compliancePenaltyCents` (`compliance-system.ts:5`); `settleWorkerPay`, `failedReviewWithholdingCents` (`labor.ts:351/431`); `PAYROLL_DEADLINE_DAYS` (7), `payrollPenaltyCents`, `workersCompPremiumCents` (`labour-management.ts:578/776/792`); `evaluateWorkSafety`, `safetyHazardRate`, `recordSafetyIncident` (`safety.ts`); `safetyIncidentRate` (`safety-system.ts:7`); `createLaborSystem` (`labor-system.ts:534`), private `runNightDomainPasses` (`:487`) and `rollInjury` (`:212`).
- `payrollPenaltyNight` registered in the Night chain (`finance-system.ts:175`); `advanceLabourComplianceNight` called from the labor Night pass (`labor-system.ts:522`); systems order is machinery→labor→finance (`systems.ts:201/204/216`).
- Filing ids include `minimum_wage_report`, `guest_worker_plan`, `pesticide_applicator_filing`; PPE profiles include the four prompted items plus `applicator_respirator`, `cut_gloves`, `fall_harness`.

## What was not verified

- No 365-day run: repeatability and economics **not established**.
- `availableToolsForState` phase admission, dispatcher normalization, injury-roll magnitudes, and year-boundary persistence were not probed.
- Prior "still open" F1 was re-derived: **not reproduced as a double charge**; the current source instead shows the payroll unfiled branch shadowed by the earlier labor pass (F-83-2). F2/F3 were not independently re-derived beyond the PPE quantity/hazard and capitalization observations.

## Searches used

- `grep "export (function|const) (LABOUR_FILING_REQUIREMENTS|fileLabourFiling|advanceLabourComplianceNight|labourFollowUpPenaltyCents|PPE_PROFILES|buyPPE|ppeHazardFactor)" include labour-compliance.ts`
- `grep "runNightDomainPasses|rollInjury"` → private in labor-system.ts
- `grep "advanceLabourComplianceNight|payrollPenaltyNight"` → callers
- `grep "name: '(get_labour_compliance_status|get_safety_status|...|pay_payroll)'"` (registry)

## Scope note

`lat.md/` was not modified per the audit contract; no Lat CLI was run.

## Enhancement pass

Re-read every report document against the persona prompt and current source.
No runtime was executed; no lat CLI, harness, model provider or test runner was
invoked.

- **Re-verified (source-verified):** F-83-1 (`labour-compliance.ts:172-189`),
  F-83-2 (`labour-compliance.ts:406-433`; `payroll-night.ts:33-87`;
  `systems.ts:204,216`), F-83-3 (`labour-compliance.ts:513-521`), F-83-4
  (`lat.md/*.md` glob).
- **Could not be re-verified without runtime:** injury-roll magnitudes,
  year-boundary persistence and 365-day economics.
- **Grep/read queries used:** `fall_harness|ppeHazardFactor|PPE_PROFILES`;
  direct reads of `labour-compliance.ts:150-219`, `:270-468`, `:500-534`,
  `payroll-night.ts:20-109`, `systems.ts:190-228`.
- **Evidence-class summary:** all enhancement claims are source-verified; no
  committed-artifact, runtime-probed or historical claim was added.
