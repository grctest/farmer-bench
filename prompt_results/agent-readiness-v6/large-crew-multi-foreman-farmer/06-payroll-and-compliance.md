# 6 Payroll and compliance

Evidence: source-verified.

| Path | Exact source | Settlement |
|---|---|---|
| Wage accrual → payable | `labor.ts#settleWorkerPay` + Night `createLaborSystem` (`labor-system.ts:1217` withholding, `:1281` comp claims, `:1362` penalty quote) | failed-review withholding escrowed; released only via owner `verify_task` ok (stage 5) |
| `pay_payroll` `tools/registry/labor-payroll.ts:19` | amount 1..wagesPayable integer (`:40-50`); covered-share premium `workersCompPremiumCents(amount×coveredShare)` (`:84-93`); insufficient cash rejected pre-posting (`:95-101`) | wages→labor, premium→insurance, cash recomputed once; partial pay preserves due day/overdue counters (`:145-162`); second full call → `VALIDATION_ERROR` no payable (no double debit) |
| Late penalty | `labour-management.ts#payrollPenaltyCents:776` compounding `(1+rate)^days−1`; Night incremental posting `finance/payroll-night.ts#payrollPenaltyNight:19` (`:100-158`) | incremental vs `payrollPenaltyAssessedCents` — no double-post on retry/growing bill |
| Workers comp | premium `:792`, claim `workersCompClaimCents:804` (medical + wage replacement), covered→deductible, uncovered→full (`labour-management.ts:825+`); `set_workers_comp` `labor-payroll.ts:189` | Night posts claim + premium quote; contractor flag rejected (`:199-208`) |
| Filings | `file_labour_compliance` `compliance.ts:843` (closed filing ids, late priced immediately, returns penalty/followUp/annualLiability); Night follow-up `labour-compliance.ts:366-390` charges only uncovered remainder, once per year per filing (`penalizedYears`) | ≤ cap by construction |
| Unfiled obligations | `labour-compliance.ts:393-441` charges `compliancePenaltyCents(daysLate,…)` once, marker `labour_filing_unfiled:<year>:<id>` in `programsState.applications`, obligation record + `LABOUR_FILING_OVERDUE` notice w/ enablingTool; parallel path `payroll-night.ts:33-87` same marker, `labourFollowUpPenaltyCents` | marker prevents double charge across both paths (shared applications list) |

**CRE-04 still open (CRE-V6-03, Medium):** `get_labour_compliance_status` (`compliance.ts:901-930`) returns requirements, filings, ppe, liability *previews* — but **not** `labourCompliance.obligations[]` (chargedCents) nor unfiled markers. Agent sees a notice + ledger lines but cannot reconcile "what was charged for unfiled filings this year" from the status tool. PPE effect: `ppeHazardFactor` published in same tool (`:915`), stock from `buyPPE` (stage 3).
