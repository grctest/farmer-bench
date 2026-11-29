# Findings and fixes — Integrated two-enterprise farmer (re-run)

**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28). The prior table (`265dcc16`, re-run `b22a8a34`) was re-verified symbol-by-symbol; **the open gap still reproduces**. Regression scenarios are **proposed, not executed**. Evidence **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F19-02 | Medium | 6 | The forage head-day budget is written by `setForageBudget` (`forage.ts:1067-1092`) and read by `forageAlerts` (`forageCoverDays(state) < targetHeadDays / herdHeadCount`, 1170-1182) and the daily feed-cover observation (`observe-views.ts:2007`), but the `manage_livestock action=feed` path never checks it. An agent can feed far beyond the budget with no rejection or warning, so the cross-domain forage constraint is advisory rather than effective. | `src/farmbench/engine/forage.ts#setForageBudget:1067` / `#forageCoverDays:1114` / `#forageAlerts:1126-1183`; consumer that should enforce: `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (feed branch) | source-verified | Enforce the budget in the feed care path (reject or warn with a specific code when consumption exceeds remaining budgeted head-days), or relabel the tool description and observation as advisory-only cover guidance. | Set a budget covering the planned head-days and feed within it; assert no warning and correct inventory draw. | Feed beyond the budget; assert a specific non-destructive rejection or warning with unchanged excess inventory. |

## Re-statused prior findings

- **F19-01 — FIXED (re-verified).** Pollination is settled at harvest: `harvestPollination` is computed from `effectiveHives` plus rented hives and multiplied into `settledValueFactor` — current owner `src/farmbench/engine/crop-completion-harvest.ts:1004-1047` (the symbol moved from `crop-completion.ts` since the prior audit). Placement is no longer only a flowering-stage effect.
- **F19-02 — STILL OPEN (source-verified).** `forage.ts#setForageBudget:1067`, `#forageCoverDays:1114`, `#forageAlerts:1170-1182` remain unchanged in behavior; the feed action does not enforce the budget. The intervening `forage.ts` diff only moved storage constants to `forage-constants.ts`.

## Now-fixed items (resolved since earlier audits, re-verified current)

- F19-01 (pollination settlement at harvest) — fixed and re-verified at its current symbol owner. **source-verified.**
- No previously-open integrated finding was resolved by commits after the prior audit. **source-verified.**
