# Stage 3 - Prevention and obligations

Verdict: **Fully functional**.

Goal: preventive spending and filings change realised risk or penalties, not just intent.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Upkeep | `get_upkeep`/`complete_upkeep`/`defer_upkeep` (`upkeep` tools) over `UPKEEP_CATEGORIES`; deferred debt accrues nightly (`applyUpkeepDeferredAccrual`) and haircuts NAV (`assetDebtHaircutPct` up to 30%) | source-verified |
| Payroll | `pay_payroll` (`labor-payroll.ts:19`) settles wages once; late payroll penalty compounds (`payrollPenaltyNight`) | source-verified |
| Tax | `file_tax_return` from day 300 once per year, state-derived position, 500 bps underpayment penalty | source-verified |
| Labour filings | `file_labour_compliance`; late penalties per deadline, bounded follow-up | source-verified |
| PPE | `buy_ppe` lowers injury risk through `ppeHazardFactor` read by Night labour and machinery hazard | source-verified |
| Lender/security | covenant checks day 306, pledge/lien guards, review window days 1-30 | source-verified |
| Effectiveness | each of these changes a measured outcome (risk, penalty, covenant, NAV), not a flag | source-verified |

## Gate results

All applicable gates pass: tools are registered, costs and effects are state-derived, refusals are specific, and each preventive spend feeds a Night or settlement consequence.

No findings at this stage.
