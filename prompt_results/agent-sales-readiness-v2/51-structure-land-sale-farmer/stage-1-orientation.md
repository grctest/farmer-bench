# Stage 1 - Orientation

- **Status: broken.** The sales observation slice is pruned to nothing at opening and after buying land, and `sell_land` is missing from the text prompt's 200-name tool slice.
- Evidence: **source** + **probe** (`--seed 1`).

## Symbols and paths

- `src/farmbench/engine/observe.ts#buildObservation` -> `src/farmbench/engine/observe-views.ts#buildObservationTail` (`salesView` at observe-views.ts:5338, returned at :6047).
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (parcels :1856-1879, structures :1880-1888).
- `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` (:82-92), `#SALES_SLICE_CHAR_BUDGET` = 900 (:48), `#SALES_SLICE_PRUNE_ORDER` (:51-69).
- `src/farmbench/engine/observe.ts#buildObservation` opportunity slice (:726-746 `selectObservedOpportunities`, `#MAX_OBSERVED_OPPORTUNITIES` = 8 at :131, `#PERSONA_CRITICAL_OPPORTUNITY_IDS` at :134-147).
- `src/farmbench/providers/prompt.ts#visibleToolNames` (:321-371), `#MAX_PROMPT_TOOL_NAMES` = 200 (:217).
- `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` (`sell_structure` lever :348-352, relevance :918-921).

## What works

- `get_observation` is available in every phase, and `get_fields`/`get_field_status` expose fields, stands and zones.
- `get_nav_breakdown` publishes the structures bucket and both bases; probe showed `structures: 9,992,382`, `environmentalQuality: -2,859,382`, holding NAV `22,511,000`.
- The opportunity selector reserves one persona-critical slot, so a sell-side lever is never fully starved (:726-746).

## What is broken or missing

1. **The whole `sales` slice is pruned at opening.** `boundSalesSlices` deletes slices in `SALES_SLICE_PRUNE_ORDER` until the JSON is under the 900-character budget, then returns `undefined` when nothing is left. Probe on `--seed 1`: `obs.sales === undefined` at opening, even though the state has 6 structures and 4 inventory lots. The same probe after `buy_land` still returns `undefined`. So `assetSales.parcels` (the only observation that ever names `sell_land`, observe-views.ts:1877) never reaches the agent.
2. **`sell_land` is not in the text prompt tool slice.** Probe: `Available tools:` had exactly 200 names; `sell_land` was absent, `get_profit_levers` was absent, `get_structure_status` was absent; `sell_structure` was present at index 28 and `buy_land` at 21. `visibleToolNames` front-loads alert/deadline tools and expansion/info tools; `sell_land` is neither, so it falls past the cap. A text-only agent is never told the tool exists.
3. **The structure-sale lever is crowded out at opening and mislabelled later.** Opening probe opportunities: `[sell_cull, poultry, crop, livestock_processing, herd, health, bootstrap_herd, buy_ppe]` - `sell_structure` is not shown because `sell_cull` (relevance 23) beats it (22) for the single reserved slot. After `buy_land`, the lever does appear - but its label is "Sell owned land or a fixed asset at the engine basis quote" while its `tool` is `sell_structure` (profit-opportunities.ts:348-352). Following it with a parcel id returns `UNKNOWN_STRUCTURE`; the land tool is `sell_land`.
4. **Structures point at the wrong enabling tool.** `assetSales.structures` rows use `enablingTool: 'get_structure_status'` (observe-views.ts:1887), and every row of `get_structure_status` says `enablingTool: 'repair_structure'` even at full condition (infrastructure.ts:499; probe confirmed all rows after a barn sale). Neither ever names `sell_structure`.
5. **`get_profit_levers` cannot be narrowed.** The handler reads `focus` (profit-levers.ts:30), but no schema key declares it; probe `{"focus":"sell_structure"}` returned `VALIDATION_ERROR ... must NOT have additional properties`. The docs promise the focus filter, so the discovery tool's main query is unreachable.

## Fix

- In `boundSalesSlices`, reserve a floor for `assetSales` (and `saleableLots`) before pruning, or split the budget per slice; a sale view that is always empty is not a bounded view.
- Add `sell_land` to the prompt's priority set (or add a `sell_land` profit opportunity) so the text slice names it once a parcel is owned; alternatively make `sell_land` an action of a tool already in the slice.
- Point structure rows and `get_structure_status` rows at `sell_structure` when the structure is idle (keep `repair_structure` for damaged/in-use rows), and fix the `sell_structure` lever label so it does not promise land.
- Declare `focus` in `get_profit_levers`' schema (or delete the handler branch and the doc claim).
