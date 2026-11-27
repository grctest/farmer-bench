# 07 — Notice seam

## Question
Do most rule kinds emit `no_execution_seam` notices instead of proposing work orders?

## Documented intent
Docs acknowledge `no_execution_seam` for a rule with no serviced asset and `needs_activation` for irrigation.

## Source-verified trace
`automation.ts`:501-517 — only `irrigation_timer` creates a work order (`createWorkOrder`, status proposed, needs `activate_work_order`). All other kinds require `assetForRule` (523); with no asset they push `applied:false, reason:'no_execution_seam'` and append `AUTOMATION_RULE_ADVISORY` (529-543). With an asset they execute an asset effect, still not a work-order proposal.

## Runtime probe
Not probed.

## Verdict
**CONFIRMED (High):** 5 of 6 kinds are advisory-only (`no_execution_seam`) unless a purchased, serviced asset exists; the suspected seam is real.

## Finding and fix
Provide a real work-order executor for each kind, or surface an explicit `advisory_only` flag in `get_automation_status` so agents do not wait for work that never appears.

**Fix:** High
