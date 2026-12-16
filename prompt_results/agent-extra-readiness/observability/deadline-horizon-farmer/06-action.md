# Stage 6 - Action

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- For rows with an `enablingTool`, the named tool exists and is the action that settles the deadline:
  `schedule_delivery`, `get_contract_settlement`, `settle_option`, `close_position`,
  `repay_term_loan`, `enroll_insurance`, `file_acreage_report`, `report_crop_loss`,
  `reinstate_certification`, `give_lease_notice`, `get_lease_status`,
  `enroll_non_crop_policy`, `file_report`, `record_chain_audit`
  (observe-alerts.ts:608-879).
- Each tool reference is validated against the registry before publication
  (observe-alerts.ts:588-606), and the same ids are used by the corresponding
  actions.

## What is broken or missing

- Rows without a tool cannot be acted on from the slice: premium due, policy dues, certification expiry (stage 4). The agent can search tools, but the deadline gives no path.
- `amountCents: null` on many rows means the agent cannot budget the action from the deadline alone.

## Fix

- Every deadline must name an enabling tool or an explicit `noActionAvailable`
  reason; populate `amountCents` from the underlying record where known
  (premium, lease rent).
