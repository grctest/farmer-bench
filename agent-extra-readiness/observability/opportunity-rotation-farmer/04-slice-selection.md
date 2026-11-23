# Stage 4 — Slice selection

## Question

Is the visible opportunity list a fixed leading slice that never rotates, or does it change with active domains — and what does the cap hide?

## Intended contract (docs)

`lat.md/tools.md#Observations` (line 25) says "a bounded `opportunities` list (up to four)". It does not describe an ordering rule, so a reader could reasonably assume a fixed prefix; `lat.md/agent-readiness.md#Adaptive strategy-switching farmer` (line 83) still documents "the four-item opportunity slice never rotates to newly active domains".

## What works

- The slice is **not** fixed. `src/farmbench/engine/observe.ts#buildObservation:1215-1222` applies `.slice(0, MAX_OBSERVED_OPPORTUNITIES)` to an already relevance-sorted list from `visibleProfitOpportunities`. With `--seed 1` the top-8 changed on every activation:
  - opening: `poultry, crop, livestock_processing, herd, health, bootstrap_herd, soil_test, precision`
  - after `manage_bees establish`: `bees` at rank 1 (`precision` pushed out)
  - after `buy_livestock dairy_cow`: `dairy` at rank 2 (`soil_test` pushed out)
  - after `build_processing_line cheese`: `value_added_batch` at rank 5 (`bootstrap_herd` pushed out)
- Across the full year the slice also changes with time, not just domains: `tax` enters at day 91 (`day>=90` relevance 20) and disappears after the year rolls over (probe `stage7_8_season.samples`).

## What is broken or missing for an AI agent

- **Tie-break starvation.** All newly active enterprises get relevance 25 from `opportunityRelevance`, and ties are broken by original catalog index (`relevance DESC, index ASC` at `profit-opportunities.ts:535-538`). With eight high-relevance levers already present, a late-catalog domain cannot enter. Probe `slice-starvation`: after building a pond, `pond` rank improves from 39 to 9 — one place outside the cap — while `get_profit_levers` returns it among 40 levers (`pondInLevers: true`, `inTop8: false`). A text-only agent that reads only the observation never sees the new aquaculture opportunity.
- **The two read surfaces disagree on breadth by design.** `get_profit_levers` returns every available lever (37 at opening, 40 after the pivot) while the observation exposes only the first 8. A developer reading only `lat.md/tools.md#Observations` would expect four; neither number appears in the doc.
- **Slice membership is invisible.** Nothing in the observation explains why an entry is present or absent (e.g. a `relevance`/`truncatedFrom` field), so the agent cannot tell that a domain is active but crowded out.

## Fix

1. Change the sort to break relevance ties by recency of activation (e.g. a state-derived `activatedAt` day) rather than catalog index, or explicitly reserve slice slots for domains that became active most recently.
2. Add `relevance` and a `truncatedCount` to the opportunity entries in `buildObservation`, and document that `get_profit_levers` is the unpaginated view.
3. Optionally raise `MAX_OBSERVED_OPPORTUNITIES` (currently 8) or add a cursor/pagination tool so late-catalog levers are reachable without a separate tool call.

## Evidence citations

`src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES:45`, `#buildObservation:1215-1222`; `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:526-540`, `#opportunityRelevance:410-523`; probe fields `stage2_source.observation_top`, `stage3_4_rotation.trace`, `slice-starvation.opening/beforePond/afterPond`, `stage7_8_season.samples`.
