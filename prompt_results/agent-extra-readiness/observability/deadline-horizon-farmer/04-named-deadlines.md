# Stage 4 - Named deadlines

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `NAMED_DEADLINE_HORIZON_DAYS = 60` (`src/farmbench/engine/observe-alerts.ts`,
  observe-alerts.ts:292) is used for the named set and for the lease-rent
  obligations branch (observe-alerts.ts:806-817).
- `namedDeadlines` (observe-alerts.ts:577-...) pushes state-backed dates with enabling tools where one exists:
  - contract delivery (`schedule_delivery`) and payment (`get_contract_settlement`) (observe-alerts.ts:608-640);
  - specialty delivery (`settle_specialty_contract`);
  - option expiry (`settle_option`), futures expiry (`close_position`), term-loan due (`repay_term_loan`/`get_upcoming_obligations`) (660-691);
  - RMA sales closing (`enroll_insurance`) and acreage report (`file_acreage_report`) (692-707);
  - RMA Dec 10 cutoff (`report_crop_loss`) (715-722);
  - certification reinstatement (`reinstate_certification`), lease notice (`give_lease_notice`), lease renewal (`get_lease_status`), negotiation expiry (`get_negotiation_status`) (746-804);
  - lease rent (`get_upcoming_obligations`) (806-817);
  - non-crop renewal (`enroll_non_crop_policy`), compliance filings (`file_report`) (818-863);
  - chain windows (`record_chain_audit`) (864-879).
- Every tool reference is validated (`validateRegisteredToolReference`, observe-alerts.ts:588-606), so a hint is never a phantom.

## What is broken or missing

- **No enabling tool** on `insurance:rma:premium_due` (708-714), per-policy `sales_closing`/`acreage_report`/`premium_due` (723-745), and `certification:*:expiry` (751-758): the agent sees a date with no action.
- The RMA rows repeat a global cutoff and per-policy dates, so the same obligation can appear twice under different ids.
- `yearIndex` is always the current year for named rows, so a deadline that falls in the next year is represented with a wrapped `daysUntil` (helper) rather than a due year.

## Fix

- Attach `enroll_insurance`/`pay_insurance_premium` (or the actual premium tool) to premium dues, `renew_certification` (or the actual application tool) to expiry, and dedupe global vs per-policy RMA rows.
