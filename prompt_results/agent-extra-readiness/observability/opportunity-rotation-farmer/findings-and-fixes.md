# Findings and fixes

Ranked by severity. Runtime not re-probed.

## Critical

None.

## High

None.

## Medium

### OR-01: only one persona-critical opportunity can ever be visible

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#selectObservedOpportunities` (`observe.ts:644-664`), `PERSONA_CRITICAL_OPPORTUNITY_IDS` (`observe.ts:106-119`), `PERSONA_CRITICAL_OPPORTUNITY_SLOTS` (`observe.ts:122`).
- Why: `rest` is built by excluding every critical id (`651-653`), and only `critical.slice(0, reserved)` with `reserved <= 1` is prepended (`660-661`). The set has twelve ids, so eleven critical sell-side levers can never appear regardless of relevance. The comment claims they are protected from being crowded out, but they are crowded out by the reserve design itself.
- Exact fix: guarantee a minimum number of critical slots (e.g. 3) and merge the remaining critical items into `rest` before slicing, or select the top `MAX_OBSERVED_OPPORTUNITIES` by relevance after forcing at least one critical.
- Positive regression: when `sell_spot` (28) and `hedge_futures` (25) both outrank the eighth generic lever, both appear.
- Negative regression: with no critical lever available the output is the same as today.

### OR-02: returned opportunities are not in descending relevance order

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#selectObservedOpportunities` (`observe.ts:660-663`).
- Why: the reserved critical row is prepended, then seven `rest` rows follow. A `rest` row with relevance 35 (e.g. newly active `bees`) is placed after a critical row with relevance 20. `lat.md/tools.md` documents selection "by descending relevance", so the observation order contradicts the contract and can mislead an agent that reads the list as priority order.
- Exact fix: choose the retained set first, then re-sort the retained rows by `(relevance desc, catalog index)` before returning.
- Positive regression: the returned list is monotonically non-increasing in relevance for any state.
- Negative regression: the retained set is unchanged where no critical lever exists.

## Low

### OR-03: opportunity truncation is silent

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#Observation.opportunities` (`observe.ts:1934`).
- Why: the slice keeps at most 8 of a much larger catalog, but the observation exposes no `opportunitiesDropped` or total. An agent cannot tell that rotation is hiding levers unless it separately calls `get_profit_levers`.
- Exact fix: add `opportunityCount` and `opportunitiesDropped` beside the list (the pattern already used for notices, `observe.ts:1984-2015`).
- Positive regression: with 20 available levers, `opportunities.length === 8`, `opportunityCount === 20`, `opportunitiesDropped === 12`.
- Negative regression: with 8 or fewer, `opportunitiesDropped` is omitted.
