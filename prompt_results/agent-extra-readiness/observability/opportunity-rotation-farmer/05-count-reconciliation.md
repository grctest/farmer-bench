# Stage 5 - Count reconciliation

**Verdict:** WORKS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- The documented number is eight (`lat.md/tools.md#Observations`: "A bounded
  `opportunities` list (up to eight, capped by
  `[[src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES]])").
- The source is exactly eight (`MAX_OBSERVED_OPPORTUNITIES = 8`,
  observe.ts:131), enforced by `selectObservedOpportunities`
  (observe.ts:742-745).
- The full catalog is much larger: `PROFIT_OPPORTUNITIES` has dozens of ids
  (profit-opportunities.ts, ids from `crop` through `sell_cull`), and
  `get_profit_levers` returns all of them, so doc and source agree on the
  *slice* while the catalog is the superset.

## What is broken or missing

- "up to eight" is correct but the observation gives no total, so a reader cannot tell whether eight means "all" or "truncated".

## Fix

- Publish `opportunitiesTotal` beside the slice.
