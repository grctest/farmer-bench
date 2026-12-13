# Stage 4 - Marketing plans

**Verdict: Executed and Effective in source. One writer, two tool aliases, validated crops and revisions; the evaluation is a coherence diagnostic, not an outcome measure.**

`record_marketing_plan` and `set_marketing_plan` resolve to the same handler (`recordMarketingPlan`), so the alias cannot drift. `createMarketingPlanRecord` validates at least one and at most the published crop maximum, rejects duplicate crops, validates non-negative shares and slices notes. `evaluateMarketingPlan` grades the plan against currently planted acres and the declared strategy - it never measures realized price or outcome variance.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `record_marketing_plan` | `info-economy.ts:1064-1130` | source-verified |
| Exposed | `set_marketing_plan` (alias) | `info-value.ts:71-78` reuses `recordMarketingPlan` | source-verified |
| Exposed | `get_marketing_plan` | `info-economy.ts:1133-1155` | source-verified |
| Executed | plan record | `createMarketingPlanRecord` (`marketing-plan.ts:197-231`) | source-verified |
| Effective | crop/share validation | `normalizeMarketingPlanCrop` (`:154-196`), duplicates (`:217-223`) | source-verified |
| Effective | revision identity | `revision: previous.revision + 1` (`:224-230`) | source-verified |
| Effective | evaluation basis is planted acres + strategy coherence | `evaluateMarketingPlan` (`:256-328`) | source-verified |
| Observable | coherence score and grade | `MarketingPlanEvaluation` (`:245-253`) | source-verified |
| Settled | no cash effect | handler writes plan state only | source-verified |
| Repeatable | revise again increments revision | `previous` from current plan (`info-economy.ts:1112-1122`) | source-verified |
| Runtime | a plan season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Alias shares one handler | `set_marketing_plan` spreads `recordMarketingPlan` (`info-value.ts:71-78`) | source-verified |
| Duplicate crop rejected | `marketing-plan.ts:217-223` | source-verified |
| Notes are bounded | `MARKETING_PLAN_NOTES_LIMIT` (`:215`) | source-verified |
| Grade is coherence, not P&L | `coherenceScore` formula (`:286-316`) | source-verified |

## Gaps

- None established. The coherence grade's limits are documented and the prompt's warning against reading it as realized outcome is correct.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
