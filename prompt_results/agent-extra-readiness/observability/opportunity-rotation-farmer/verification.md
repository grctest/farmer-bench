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

## Enhancement pass

Re-verified against current source:

- `MAX_OBSERVED_OPPORTUNITIES = 8`, the twelve-id `PERSONA_CRITICAL_OPPORTUNITY_IDS` set and `PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1` (`observe.ts:103,106-119,122`).
- `selectObservedOpportunities` still excludes all critical ids from `rest`, prepends at most one critical and does not re-sort (`observe.ts:644-664`).
- `Observation.opportunities` still lacks a count/dropped field (`observe.ts:1934`); no `opportunitiesDropped`/`opportunityCount` exists under `src/farmbench`.
- Relevance values quoted in the README still hold: `bees` 35 (`profit-opportunities.ts:817-818`), `pollination_contract` 32 (`819-826`), `dairy`/`poultry` 31 (`827-836`), `diversified` 25 (`847-850`), `pond` 25 (`851-852`).
- `lat.md/tools.md#Observations` still documents "up to eight" and "descending relevance ... one slot reserved".

Not re-verified / not possible without runtime: whether a newly active domain actually enters the 8-slot slice in a seeded pivot season, and settlement of every advertised lever. Runtime not re-probed (no dispatcher probe authorized).

Grep/read queries used: `MAX_OBSERVED_OPPORTUNITIES|PERSONA_CRITICAL_OPPORTUNITY_SLOTS|PERSONA_CRITICAL_OPPORTUNITY_IDS|selectObservedOpportunities` in `src/farmbench/engine/observe.ts`; `export function visibleProfitOpportunities|visibleValidatedProfitOpportunities|PROFIT_OPPORTUNITIES` in `profit-opportunities.ts`; `opportunitiesDropped|opportunityCount` across `src/farmbench`; reads of `observe.ts:95-134,630-710,1920-1949,3195-3234`, `profit-opportunities.ts:460-960`, `observe-views.ts:3630-3659`, `tools/registry/profit-levers.ts`.

Evidence classes after the pass: source-verified 3, runtime-probed 0, committed-artifact 0, historical 0.
