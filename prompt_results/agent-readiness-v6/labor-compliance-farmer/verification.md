# Verification - method and limits

- Read every non-test Markdown file directly under `lat.md/` (58 files) plus root `README.md` and `CHANGELOG.md`; did not read `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` or `deferred/`.
- Traced `file_labour_compliance`, `buy_ppe`, `get_labour_compliance_status`, `pay_payroll` and `set_workers_comp` from the registry through their handlers.
- Followed `LABOUR_FILING_REQUIREMENTS`/`LABOUR_FILING_IDS`/`fileLabourFiling`/`advanceLabourComplianceNight`/`labourFollowUpPenaltyCents`/`PPE_PROFILES`/`buyPPE`/`usablePPEQuantity`/`ppeHazardFactor`/`ppeStatus`/`sprayPPEStocked`/`labourFilingAnnualLiabilityCents`, `compliance-system.ts#compliancePenaltyCents`, `labor.ts#settleWorkerPay`/`failedReviewWithholdingCents`, `labour-management.ts#PAYROLL_DEADLINE_DAYS`/`payrollPenaltyCents`/`workersCompPremiumCents`, `labor-system.ts#createLaborSystem`/`runNightDomainPasses`/`rollInjury`, `safety-system.ts#safetyIncidentRate`, `finance/payroll-night.ts#payrollPenaltyNight`, the finance composer, `observe.ts#buildObservation`, `observe-alerts.ts#labourComplianceObservation`, and the labour-compliance block of `assertStateInvariants`.
- Re-derived LC-1/LC-2 from the two Night authorities and their markers; re-checked prior F1 at current source.
- No `bun test`, no full check chain, no `lat check`, no app run, no dispatcher probe, no live provider. Runtime behaviour is **not re-probed**.
- No fixed seed was set because no run was executed; ruleset `realism_v1`, canonical `standard` opening and 365-day horizon are recorded for a future probe.
- No EIO or mount error was encountered.
- Evidence classes: source-verified only; prior audit ids are historical leads re-checked in source.
