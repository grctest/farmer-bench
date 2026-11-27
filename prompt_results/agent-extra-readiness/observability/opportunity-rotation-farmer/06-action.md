# Stage 6 — Action

## Question

Can the agent act on a newly surfaced opportunity through a real tool — and does the action actually settle?

## Intended contract (docs)

`lat.md/tools.md#Observations` (line 25) says each opportunity "carries `tool`, `label` and `requires` so a text-only agent can act on it". `lat.md/tool-catalog.md#Info, compliance, and systems` (line 41) calls `get_profit_levers` a read-only list "with prerequisite tools". `lat.md/livestock.md#Apiary` (lines 19–23) describes honey production as a real enterprise.

## What works

- Newly surfaced levers point at real, callable tools. Probe `stage3_4_rotation.actions`: `manage_bees {action:'establish'}`, `buy_livestock {speciesId:'dairy_cow',head:2}`, `build_processing_line {kind:'cheese'}` and `build_fish_pond {fieldId:'F-001',acres:1}` all returned `ok:true` and mutated state (apiary, herd, `valueAdded.lines`, `aquaculture.ponds`). Cash moved from 10,000,000c to 117,948c after the two capital purchases, so these are not notices.
- Acting on the `bees` lever settles through a real chain: after 180 days, `manage_bees {action:'harvest'}` at evening returned `ok:true`, minted lot `HNY-0-181-evening-208` (`honey_extracted`, 11 lb, `valueCents: 5500`), charged 1800c extraction labour and added ledger postings (207 → 210). A follow-up `sell_product {product:'honey_extracted', lotId, quantity:1}` returned `ok:true` with `revenueCents: 500`, `netRevenueCents: 499` and moved cash 9,601,680c → 9,602,179c (probe `settlement-seed1.honey_settlement`). This is a genuine state mutation and cash settlement, not a no-op.

## What is broken or missing for an AI agent

- **The lever's named tool does not settle by itself.** The `bees` entry says label "Manage hives and sell honey", tool `manage_bees`, requires "an apiary". `manage_bees harvest` only mints a lot and *reduces* cash by the 1800c labour charge (`harvestCashDeltaCents: -1800`); the cash receipt requires a second, unadvertised `sell_product` call with `product:'honey_extracted'`. A text-only agent following only the lever metadata sees a loss, not a profit.
- **Advertised levers that are not actionable at seed 1.**
  - `direct_sale` is visible at opening with only input inventory (`diesel`, `layer-ration`, `straw-bedding`, `spare-parts`); `sell_direct {channel:'direct_local', crop:'diesel'}` → `VALIDATION_ERROR` (probe `settlement-seed1.advertised_direct_sale`).
  - `value_added_batch` becomes visible after a line is built even with no raw kg lot; `process_value_added_batch {lineId, lotId:''}` → `UNKNOWN_ID` (probe `stage6_action.value_added_batch_without_raw_lot`).
  - `perennial` is visible at opening with no block; `establish_perennial_block {fieldId:'F-001', cropId:'apple', trainingSystem:'open_center'}` → `INSUFFICIENT_FUNDS` (72,000,000c establishment vs 10,000,000c opening cash; probe `settlement-seed1.perennial_rotation`).
- `offer_agritourism {offeringId:'u_pick'}` at day 1 → `OUT_OF_SEASON`, yet its lever is advertised without a season caveat in `requires` (the `programs`/`risk_disaster_aid` levers do carry caveats in their labels).

## Fix

1. Extend `ProfitOpportunity` with an optional `settleTool`/`settleHint` field; for `bees` emit `sell_product` with `product:'honey_extracted'` so the agent can complete the cash loop from the lever alone. `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:139-143`.
2. Tighten `opportunityAvailable` (`profit-opportunities.ts:310-407`): `direct_sale` should require a lot with a saleable `productId`/grade (not `inventory.length>0`); `value_added_batch` should require a raw kg lot; `pond` should require an existing pond; `perennial` should require an established block or be labelled as a bootstrap action with a cost warning.
3. Carry seasonal caveats in `requires` for `agritourism` (and any other season-gated lever) or gate availability on `seasonForRunDay`.

## Evidence citations

`src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:16-307`, `#opportunityAvailable:310-407`; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:24-40`; `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees:87`; `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney:24`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/tools/registry/market-channels.ts#sell_direct:208`; probe fields `stage3_4_rotation.actions`, `stage6_action`, `settlement-seed1.advertised_direct_sale`, `.honey_settlement`, `.perennial_rotation`.
