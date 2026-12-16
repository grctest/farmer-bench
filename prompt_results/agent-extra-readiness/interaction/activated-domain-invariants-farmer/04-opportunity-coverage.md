# Stage 4 - Opportunity coverage

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`
  (profit-opportunities.ts:1036-1059) is recomputed from state each call:
  it maps `PROFIT_OPPORTUNITIES` through `opportunityRelevance` and
  `opportunityAvailable`, sorts by relevance descending with catalog index as
  tie-break, and resolves each advertised tool through
  `validateRegisteredToolReference`.
- `assertOpportunityRelevanceCoverage` runs at module load (profit-opportunities.ts:1013-1033)
  and throws on a missing or stale relevance case, so no lever can be silently
  starved of a case.
- The catalog covers every real domain: `herd`, `dairy`, `poultry`, `wool`,
  `health`, `bees`, `pollination_contract`, `pond`, `storage`,
  `bootstrap_machine`, `bootstrap_land`, `automation`, `processing`, `energy`,
  `digester`, `plan` (profit-opportunities.ts:124-320).

## What is broken or missing

- The observation copies at most eight (observe.ts:131, 726-746), so coverage
  exists in the catalog but not necessarily on the agent's screen; rotation is by
  relevance, not guaranteed.
- No manure-specific lever exists in the catalog (closest are `storage` and
  `plan`), so the manure domain is active with no dedicated opportunity.
- Relevance is a hidden numeric ordering; the agent sees the result, not why a
  lever rotated in.

## Fix

- Add a manure lever (e.g. apply stored manure / activate pollution rider) with
  an explicit relevance case, and publish `relevance` on each observed row so
  rotation is explainable.
