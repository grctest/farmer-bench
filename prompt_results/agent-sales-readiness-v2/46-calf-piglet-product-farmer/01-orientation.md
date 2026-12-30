# 01 — Orientation

## Scope

Does `buildObservation` surface saleable young-stock animals and their catalog product ids?

## What the docs say

- `lat.md/livestock.md#Detail levels` and `lat.md/livestock-systems.md#Weaning and young-stock sale` describe the wean → process → sale chain.
- `lat.md/tool-plumbing.md#Tool plumbing` says `speciesForLivestockProduct` picks the herd species whose welfare prices a product and that the mapping is engine-authoritative.
- `lat.md/tool-catalog.md` frames `get_observation` as the agent's orientation surface.

## Source trace

- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) assembles the observation payload from the sales slices built by `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 1574).
- `buildSalesObservationSlices` builds `saleableLots` from `state.inventory` sorted by id and **sliced to `SALES_SLICE_LIMIT = 4`** (`src/farmbench/engine/observe-views-slices.ts:109`), then `boundSalesSlices` prunes it again under a **900-character budget** (`SALES_SLICE_CHAR_BUDGET`, `observe-views-slices.ts:114`). Because each lot row is large, the floor slice is trimmed down to a single row.
- The saleable-lot quote is derived from `finishedGoodPriceCentsPerKg(lot.productId) ?? market?.pricesCents[lot.productId] ?? 0` (`observe-views.ts:1632-1652`). Livestock products have no `market.pricesCents` entry, so `basePriceCentsPerUnit` is `0` and `netQuoteCentsPerUnit` clamps to `1`.
- The observation's `herds` slice comes from `HerdObservation`; neither `weanedHead` nor a `saleProductId` is published by `observe.ts`, and `get_herd_status` does not return `weanedHead` either.
- The only young-stock readout is a farm-level `weanedHeadPremiumCents` in the observation extras (`observe.ts:899-958`).

## Runtime evidence (`runtime-probed`, seed 1)

`probes/probe-observation.ts`:

- With two inventory lots `beef-calf` (grade A) and `piglet` (grade A, ids `L-000A`/`L-000P`) at the front of the sort, `get_observation` returns `sales.saleableLots` of length **1**, containing only `beef-calf` — the piglet lot is trimmed by the 900-character `boundSalesSlices` budget; without the id prefix the starter inventory (`L-001..L-004`) occupies the slice and the young-stock lots are dropped entirely.
- When a `beef-calf` lot is forced to the front of the slice, it is reported as `{basePriceCentsPerUnit: 0, netQuoteCentsPerUnit: 1, spotQuoteCentsPerUnit: 0, sellable: true}` — a thousandth of the 150,000¢/head it actually settles at.
- After injecting a weaned herd, `get_observation` contains only the scalar `weanedHeadPremiumCents: 30000` inside an extras block; there is no per-herd weaned count and no product id. `get_herd_status` for the same herd omits `weanedHead` entirely.
- The bounded `opportunities` list contains no young-stock sale lever; `livestock_processing` points at `send_to_processing`, which is the carcass/cull outlet, not `process_livestock`.

## What works

- Herd records, head counts, average weight and species are visible in `get_observation.herds`.
- After a `wean` call the farm-level `weanedHeadPremiumCents` moves, so a careful agent can detect that weaning happened.

## What is broken or missing for an AI agent

- **F-01 (High): young-stock lots are dropped from `sales.saleableLots` by the 4-lot cap and, when shown, are misquoted at 1¢.** The observation cannot be used to plan the sale price, which is the core of this lens.
- **F-03 (Medium): per-herd weaned state and the mapped sale product id are not published.** The agent must remember the `wean` response and know which of `beef-calf` / `piglet` to call `process_livestock` with.
- **F-04 (Medium): no young-stock opportunity or enabling-tool hint is surfaced.** The only related lever points at a different outlet.

## Fix

- In `buildSalesObservationSlices`, route livestock-product lots through `livestockProductBaseQuoteCents`/`settledLotPriceCents` instead of the crop market register, and prioritise livestock product lots in the bounded slice.
- Add `weanedHead` and `weanedSaleProductId` to `HerdObservation` and mirror them in `get_herd_status` (`src/farmbench/tools/livestock/registry-livestock.ts`).
- Add a `young_stock_sale` `ProfitOpportunity` in `src/farmbench/engine/profit-opportunities.ts` naming `manage_livestock`, `process_livestock` and `sell_product`.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **partial** — herds are observable; saleable young-stock product value is not.
