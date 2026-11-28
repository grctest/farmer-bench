# Stage 4 — Named deadlines

**Lens audit stage** of the deadline-horizon-farmer operational loop. Verdict: PASS — named deadlines use the long horizon..

## What works
- `observe-alerts.ts#NAMED_DEADLINE_HORIZON_DAYS = 60` (line 150) feeds `namedDeadlines` (412–439): lease rent (614–625), insurance renewals (626–651), compliance filings (652–663), chain windows, labour filings, payroll, safety inspection, power/negotiation expiry.
- Every named deadline validates its `enablingTool` (426–437); examples observed: `file_report`, `enroll_non_crop_policy`, `get_upcoming_obligations`, `report_crop_loss`.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/observe-alerts.ts#namedDeadlines`, `#NAMED_DEADLINE_HORIZON_DAYS`.
- committed-artifact: `lat.md/tools.md#Observations` (60-day named-deadline horizon).
- runtime-probed: opening `--seed 1` deadlines included `filing:insurance_sales_closing` (14d), `filing:property_tax_installment_1` (30d), `labour_filing:minimum_wage_report` (59d), each with an enabling tool.

## Stage verdict
PASS — named deadlines use the long horizon.
