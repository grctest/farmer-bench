# Findings and fixes — Integrated two-enterprise farmer

Severity-ranked, re-derived from current source. Regression scenarios are proposed, not executed.
Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding | Exact current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F19-02 | Medium | 6 | The forage head-day budget is written by `setForageBudget` and read by `forageAlerts` (`forageCoverDays(state) < targetHeadDays / herdHeadCount`) and the daily feed-cover observation, but the `manage_livestock action=feed` path never checks it. An agent can feed far beyond the budget with no rejection or warning, so the cross-domain forage constraint is advisory rather than effective. | src/farmbench/engine/forage.ts#setForageBudget:1086,#forageCoverDays:1133,#forageAlerts:1189-1201; consumer that should enforce: src/farmbench/tools/livestock/registry-livestock.ts (feed action) | Enforce the budget in the feed care path (reject or warn with a specific code when consumption exceeds remaining budgeted head-days), or relabel the tool description and observation as advisory-only cover guidance. | Set a budget covering the planned head-days and feed within it; assert no warning and correct inventory draw. | Feed beyond the budget; assert a specific non-destructive rejection or warning with unchanged excess inventory. |

## Re-statused prior findings

- **F19-01 — FIXED.** `crop-completion.ts:2127-2171` computes `harvestPollination` from `effectiveHives` plus rented hives at harvest and multiplies it into `settledValueFactor`; placement is no longer only a flowering-stage effect.
- **F19-02 — STILL OPEN.** `forage.ts#setForageBudget` records a budget and `forageCoverDays` is read by alerts and observations (`forage.ts:1189-1201`, `observe-views.ts:2230`), but the feed action does not enforce the budget.
