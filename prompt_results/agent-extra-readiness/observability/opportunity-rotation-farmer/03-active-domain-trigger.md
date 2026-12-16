# Stage 3 - Active-domain trigger

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `opportunityAvailable` reads live farm state (herds, apiary, ponds, machines,
  inventory, cash) through explicit cases, and `assertOpportunityAvailabilityCoverage`
  runs at module load so an unknown id throws in the switch default
  (`lat.md/runner-scripts.md#Quality and disclosure helpers`).
- Domain-backed levers exist for livestock (`herd`, `dairy`, `poultry`, `wool`,
  `health`), apiary/bees (`bees`, `pollination_contract`), aquaculture (`pond`),
  machinery (`bootstrap_machine`), storage (`storage`) and automation
  (`automation`) (`src/farmbench/engine/profit-opportunities.ts`).
- Because the list is rebuilt per read (`buildObservation` calls
  `visibleProfitOpportunities`), a mid-season purchase can make a new lever
  available on the next phase.

## What is broken or missing

- Nothing makes a *newly* active domain's lever jump ahead: relevance is not a function of recency of activation, and the tie-break is catalog order.
- Manure has no lever at all, so one active domain can never produce an opportunity.
- The eight-slot cap means a new lever can be available yet invisible.

## Fix

- Add a bounded activation-recency boost to `opportunityRelevance` (domain active since N days -> higher score) so a pivot actually rotates the feed, and add the missing manure lever.
