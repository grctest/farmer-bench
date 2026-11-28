# Findings and fixes — Integrated two-enterprise farmer

**Re-run metadata:** Re-derived from current source at commit `b22a8a34` (2026-11-28). The prior v6 table (commit `265dcc16`) was re-verified symbol-by-symbol; `forage.ts` is unchanged since, so F19-02 remains open and F19-01 remains fixed. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F19-02 | Medium | 6 | The forage head-day budget is written by `setForageBudget` (forage.ts:1086) and read by `forageAlerts` (`forageCoverDays(state) < targetHeadDays / herdHeadCount`, 1189-1201) and the daily feed-cover observation, but the `manage_livestock action=feed` path never checks it. An agent can feed far beyond the budget with no rejection or warning, so the cross-domain forage constraint is advisory rather than effective. | src/farmbench/engine/forage.ts#setForageBudget:1086 / #forageCoverDays:1133 / #forageAlerts:1189-1201; consumer that should enforce: src/farmbench/tools/livestock/registry-livestock.ts (feed action) | source-verified | Enforce the budget in the feed care path (reject or warn with a specific code when consumption exceeds remaining budgeted head-days), or relabel the tool description and observation as advisory-only cover guidance. | Set a budget covering the planned head-days and feed within it; assert no warning and correct inventory draw. | Feed beyond the budget; assert a specific non-destructive rejection or warning with unchanged excess inventory. |

## Re-statused prior findings

- **F19-01 — FIXED (re-verified).** `crop-completion.ts:2127-2171` computes `harvestPollination` from `effectiveHives` plus rented hives at harvest and multiplies it into `settledValueFactor`; placement no longer only a flowering-stage effect.
- **F19-02 — STILL OPEN (source-verified).** `forage.ts#setForageBudget:1086`, `#forageCoverDays:1133`, `#forageAlerts:1189-1201` unchanged; the feed action does not enforce the budget.

## Now-fixed items (resolved since earlier audits, re-verified current)

- F19-01 (pollination settlement at harvest) — fixed and re-verified. **source-verified.**
- No previously-open integrated finding was resolved by commits `d65e9624` or `b22a8a34`; F19-02 remains open. **source-verified.**
