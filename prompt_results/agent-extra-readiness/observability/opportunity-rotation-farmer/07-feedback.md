# Stage 7 — Feedback

## Question

After acting on a newly surfaced opportunity, does the opportunity feed update to reflect the new state?

## Intended contract (docs)

`lat.md/tools.md#Observations` (lines 19–25) says the provider loop rebuilds the observation per round and that notice volume/terminal work orders are filtered, implying the view tracks state identity. `lat.md/design-decisions.md#Immutable state` (line 23) notes observation caching by state identity; `lat.md/runner-internals.md#Observation and result caching` (lines 67–71) describes `src/farmbench/engine/observe.ts#cachedObservation`.

## What works

- `buildObservation` is state-derived, and each successful mutation produces a new state identity, so the feed updates. Probe `stage3_4_rotation.trace` shows the top-8 changing after every mutation: `bees` (rank 1), `dairy` (rank 2), `value_added_batch` (rank 5). The full `visibleProfitOpportunities` list grows 37 → 38 → 39 → 40 across those activations.
- `get_profit_levers` reflects the same change: `focus:'bees'` returns 0 before establishment and 1 after; full lever count grows 37 → 40.
- Time-based feedback also works: `tax` enters the slice at day 91 because `opportunityRelevance` checks `clock.day>=90 && unfiled tax` (probe `stage7_8_season.samples`), and it drops out in year 1 once filed.
- After the honey harvest and sale, the `bees` lever remains visible and the feed does not regress (probe `settlement-seed1.honey_settlement.afterHarvest.top8`).

## What is broken or missing for an AI agent

- Feedback is **rank-only**: no entry is annotated "new", "changed" or "actioned". After `manage_bees harvest`, the observation is byte-identical in its `opportunities` array; the agent must inspect `apiary`/inventory to see the effect. There is no `opportunityDelta` or last-action result in the feed itself.
- Feedback is **incomplete for crowded-out domains**: building the pond activates `aquaculture` and raises `pond` relevance 0 → 25 (rank 39 → 9) but leaves the observable top-8 unchanged (probe `slice-starvation`). From the observation alone it looks like nothing happened.
- The cache contract is correct but means a same-tick read after a tool call that returns an unchanged state (e.g. a rejected tool) will not refresh; agents should rely on the returned envelope, which is not surfaced in the feed.

## Fix

1. Add an `opportunityDelta` view to `buildObservation` listing levers that newly became available/relevant this tick (compare against the previous cached state by id), and expose a `lastToolResult` summary for the round.
2. Include `relevance`, `rank` and `truncatedCount` on each opportunity entry so an agent can see that a domain is active but crowded out, and can call `get_profit_levers` deliberately.
3. Ensure newly activated enterprise levers get a relevance above the static prefix (see stages 3–4) so at least one observable slot is guaranteed to change.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:1120,1215-1222`, `#cachedObservation`; `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:526`, `#opportunityRelevance:450-454`; probe fields `stage3_4_rotation.trace`, `stage7_8_season.samples`, `slice-starvation.afterPond`, `settlement-seed1.honey_settlement.afterHarvest`.
