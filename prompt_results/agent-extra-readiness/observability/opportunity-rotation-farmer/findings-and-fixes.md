# Findings and fixes - opportunity rotation

**Verdict: READY-WITH-GAPS.** The feed is live and relevance-driven with an
enforced case per lever, but rotation to new domains is neither guaranteed nor
tested.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - The opportunity slice has no rotation policy

- Evidence: `src/farmbench/engine/observe.ts#selectObservedOpportunities`
  (observe.ts:726-746) reserves one persona-critical slot and fills by
  relevance; `MAX_OBSERVED_OPPORTUNITIES = 8` (observe.ts:131). Ordering comes
  from `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`
  (profit-opportunities.ts:1036-1059).
- Impact: a newly active domain's lever can stay below permanently high-
  relevance levers forever; "opportunities rotate to newly active domains" is
  not guaranteed.
- Fix: add bounded activation-recency to relevance or round-robin across active
  domains using a persisted `lastShownPhase`; add a fixed-seed pivot test.

## Medium

### F2 - Manure domain has no lever

- Evidence: `PROFIT_OPPORTUNITIES` ids (profit-opportunities.ts) contain no
  manure entry.
- Fix: add one (apply stored manure / pollution rider) with a relevance case.

### F3 - Relevance and omissions are hidden

- Evidence: observed rows carry only id/tool/label/requires/enablingTool
  (observe.ts:4342-4349); totals are absent.
- Fix: publish relevance and `opportunitiesTotal`.

### F4 - No activation-recency signal

- Evidence: `opportunityRelevance` reads state facts, not when a domain became active (profit-opportunities.ts); no activation timestamp exists in state.
- Fix: persist a bounded domain-activation day and use it in relevance.

## Low

### F5 - No opportunity delta

- Evidence: `observationDelta` covers fields/herds/workOrders/alerts/notices/
  deadlines/postings/events only (observe.ts:4759-4776).
- Fix: add added/removed opportunity ids.

### F6 - No committed pivot-season probe

- Evidence: no test asserts a new domain's lever becomes visible (stage 8).
- Fix: add the probe described in stage 8.

## Verified working (not findings)

- The list is rebuilt from state per read, not frozen at session creation
  (profit-opportunities.ts:1036-1059; observe.ts:4337-4351).
- Every lever id has an enforced relevance case
  (`assertOpportunityRelevanceCoverage`, profit-opportunities.ts:1014-1033).
- Every advertised tool is validated against the live registry
  (profit-opportunities.ts:1058-1059; observe.ts:4339-4341).
- The documented count (eight) matches the source cap
  (`lat.md/tools.md#Observations`; observe.ts:131).
