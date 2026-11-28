# Findings and fixes — Regenerative no-till / cover-crop crop farmer

Current-source, source-verified findings. Fixes and regression scenarios are **proposed only**. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F22-01 | Medium | 2 Policy/plan; 7 Profit | `cropPlanLedgerVariance` sums debits from postings whose `memo` string contains `plan.fieldId` (`.filter((posting) => posting.memo.includes(plan.fieldId))`). Field ids are not structured posting fields, so unrelated postings whose memo mentions the id are counted and relevant postings without it are omitted; the realized-cost and margin variances shown by `get_field_budget` can be wrong. | src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance; src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries (get_field_budget) | Add a structured `fieldId` (or posting tag) to ledger postings and filter on that field instead of `posting.memo.includes(...)`; fall back to marking the variance advisory when no structured link exists. | Record a plan, perform work on its field, and assert realized cost equals exactly the postings tagged with that field id. | Create two fields whose ids are substrings of each other and assert each plan variance includes only its own field costs. |

## Resolved since the prior audit (fixed in current source)

None. F22-01 was re-verified as still present by direct read of `crop-plan.ts#cropPlanLedgerVariance`; no finding was removed or downgraded.

## Historical / remediated leads (not current findings)

- Prior finding V22-01 is remediated: `cropPlanBudget` returns `assumptionOnly: true` and `get_field_budget` exposes a `ledgerVariance` rather than only caller assumptions.
- `rotationPenaltyForFieldZone` is consumed by `rotationAcceptance` and `crop-zones.ts`; it is not a dead helper. Direct caller search confirmed live use.
