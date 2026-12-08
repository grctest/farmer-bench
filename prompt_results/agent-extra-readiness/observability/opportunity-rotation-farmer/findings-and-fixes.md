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
- Re-verified: `observe.ts:644-664` still matches; `PERSONA_CRITICAL_OPPORTUNITY_IDS` has twelve entries (`observe.ts:106-119`) and `PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1` (`observe.ts:122`). (source-verified)
- Exact fix: guarantee a minimum number of critical slots (e.g. 3) and merge the remaining critical items into `rest` before slicing, or select the top `MAX_OBSERVED_OPPORTUNITIES` by relevance after forcing at least one critical.
- Improved fix: prefer the second option, but force only a critical with positive relevance. `specialty_sale` can be `available` with relevance 0 (a barley/programme lot that is not malting grade: `profit-opportunities.ts:516-525` vs `874-875`), so the single reserved slot can be spent on a zero-relevance row and prepended ahead of a relevance-30 lever. Raising the slot count to 3 (the first option) would amplify that. `selectObservedOpportunities` already accepts `reservedCriticalSlots` (`observe.ts:646,654-655`) but no caller passes it, so a tuning-only change is possible without a signature change.
- Regression addition: a state with `specialty_sale` available at relevance 0 and `bees` at 35 must not show `specialty_sale` ahead of `bees`.
- Positive regression: when `sell_spot` (28) and `hedge_futures` (25) both outrank the eighth generic lever, both appear.
- Negative regression: with no critical lever available the output is the same as today.

### OR-02: returned opportunities are not in descending relevance order

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#selectObservedOpportunities` (`observe.ts:660-663`).
- Why: the reserved critical row is prepended, then seven `rest` rows follow. A `rest` row with relevance 35 (e.g. newly active `bees`) is placed after a critical row with relevance 20. `lat.md/tools.md` documents selection "by descending relevance", so the observation order contradicts the contract and can mislead an agent that reads the list as priority order.
- Re-verified: prepend-then-append is still `observe.ts:660-663`; `sell_ecosystem_credits` still returns relevance 20 with no verified record (`profit-opportunities.ts:900-905`) while `bees` returns 35 with an apiary (`817-818`). (source-verified)
- Exact fix: choose the retained set first, then re-sort the retained rows by `(relevance desc, catalog index)` before returning.
- Positive regression: the returned list is monotonically non-increasing in relevance for any state.
- Negative regression: the retained set is unchanged where no critical lever exists.

## Low

### OR-03: opportunity truncation is silent

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#Observation.opportunities` (`observe.ts:1934`).
- Why: the slice keeps at most 8 of a much larger catalog, but the observation exposes no `opportunitiesDropped` or total. An agent cannot tell that rotation is hiding levers unless it separately calls `get_profit_levers`.
- Re-verified: `Observation.opportunities` (`observe.ts:1934`) still has no count/dropped sibling, and grep finds no `opportunitiesDropped`/`opportunityCount` anywhere under `src/farmbench`; the notices precedent (`noticeCount`/`noticesDropped`) is at `observe.ts:1984,2013-2017`. (source-verified)
- Exact fix: add `opportunityCount` and `opportunitiesDropped` beside the list (the pattern already used for notices, `observe.ts:1984-2015`).
- Positive regression: with 20 available levers, `opportunities.length === 8`, `opportunityCount === 20`, `opportunitiesDropped === 12`.
- Negative regression: with 8 or fewer, `opportunitiesDropped` is omitted.

## Enhancement pass summary

| ID | Original | Disposition | Evidence |
| --- | --- | --- | --- |
| OR-01 | Medium | Confirmed (fix improved) | `observe.ts:644-664`, `106-119`, `122`; `profit-opportunities.ts:516-525,874-875` |
| OR-02 | Medium | Confirmed | `observe.ts:660-663`; `profit-opportunities.ts:817-818,900-905` |
| OR-03 | Low | Confirmed | `observe.ts:1934`, `1984`, `2013-2017` |

Counts: 3 confirmed, 0 corrected, 0 invalidated, 0 new. All evidence is source-verified; runtime not re-probed.
