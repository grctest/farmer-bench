# Verification

## What was verified

- `visibleProfitOpportunities` has live callers (`observe-views.ts:3645`, `tools/registry/profit-levers.ts:31`).
- It filters by availability and sorts by relevance desc, index tie-break (`profit-opportunities.ts:924-936`).
- `opportunityRelevance` rises for newly active domains (`profit-opportunities.ts:748-920`).
- `MAX_OBSERVED_OPPORTUNITIES = 8` (`observe.ts:103`) and `lat.md/tools.md` documents "up to eight": the suspected four-vs-eight mismatch does **not** reproduce.
- `selectObservedOpportunities` reserves at most one critical slot and excludes all other critical ids (`observe.ts:644-664`).
- The resulting list is not globally relevance-sorted (`observe.ts:660-663`).

## What was not verified

- No pivot-season run or `--seed 1` dispatcher probe; runtime **not re-probed**.
- Settlement of every advertised opportunity tool (only registration validation was traced).
- Whether a newly active domain actually enters the 8-slot slice in a real season, though the relevance arithmetic makes it likely.

## rg queries used

- `visibleProfitOpportunities|opportunityAvailabilityReport|PROFIT_OPPORTUNITIES` in `src/farmbench/engine/profit-opportunities.ts`
- `MAX_OBSERVED_NOTICES|visibleProfitOpportunities` in `src/farmbench/engine/observe-views.ts`
- `visibleValidatedProfitOpportunities|fullOpportunityReport|buildBriefing` in `src`

## Evidence summary

Rotation and count reconciliation are source-verified. Three slice-selection findings: two Medium (single critical slot; non-descending order) and one Low (silent truncation). No runtime evidence.

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days. Runtime not re-probed.
