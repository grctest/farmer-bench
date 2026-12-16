# Stage 2 - Opportunity source

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` (profit-opportunities.ts:1036-1059):

1. maps each `PROFIT_OPPORTUNITIES` entry with its catalog index and a relevance score from `opportunityRelevance(item, state)`;
2. filters by `opportunityAvailable(item, state)`;
3. sorts by relevance descending, then catalog index (deterministic tie-break);
4. resolves the advertised tool through `validateRegisteredToolReference` and drops entries whose tool is not registered.

`assertOpportunityRelevanceCoverage` runs at module load (profit-opportunities.ts:1014-1033), throwing on a missing or stale relevance case, so every lever id is handled explicitly.

## What is broken or missing

- Relevance is a private number: the caller gets an ordered list, not the score or the reason.
- Availability is checked per lever but the ordering is global, so a newly available lever with modest relevance sits behind permanently high-relevance ones.
- The advertised tool is special-cased for `sell_power_export` (metered vs. contract-settlement), which is good but shows the tool mapping is partly ad hoc.

## Fix

- Return `{ item, relevance, available, reason }` rows (already `FullOpportunityRow` in `fullOpportunityReport`, profit-opportunities.ts:748-779) and publish relevance on the observed entries.
