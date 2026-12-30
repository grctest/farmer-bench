# 01 — Orientation

## What the persona needs

Before committing a graded grain lot, the agent needs to see the lot's grade, the grade-to-price haircut, the current engine quote, and the buyer terms or bid that will receive it.

## Docs intent

- [[events-markets#Markets and prices]]: quotes are state-derived, re-readable and settled against inventory lots.
- [[enterprise-economics#Chains and sale paths]]: the lot's settled value is `settledLotPriceCents`; buyer reputation is applied after the grade floor.
- [[crops#Crops and soil#Harvest grading and settlement]]: grade is formed at harvest and persisted on the lot.

## Source trace

- `buildObservation` in [observe.ts](/workspace/farmer-bench/src/farmbench/engine/observe.ts) calls `buildSalesObservationSlices` in [observe-views.ts](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1574).
- `saleableLots` is built from `state.inventory.filter(qty>0).sort(byId).slice(0, SALES_SLICE_LIMIT)` ([observe-views.ts:1596](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1596)); `SALES_SLICE_LIMIT` is **4** ([observe-views-slices.ts:109](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:109)).
- Each row carries `grade`, `gradeDiscountRate`, `basePriceCentsPerUnit`, `netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit`, `spotQuoteSource`, and `enablingTool`; the slice also publishes `gradeDiscountLadder` ([observe-views.ts:1617-1836](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1617)).
- `spotQuoteCentsPerUnit` comes from `spotQuoteForLot` ([markets.ts:860](/workspace/farmer-bench/src/farmbench/engine/markets.ts:860)), so it reflects the grade floor and buyer standing.
- The whole sales projection is pruned by a **900-character** budget (`SALES_SLICE_CHAR_BUDGET`, [observe-views-slices.ts:113](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:113)); `buyerTerms` is first in the prune order.

## Fixed-seed runtime evidence (`--seed 1`)

Probe `bun /tmp/grade-probe.ts orientation`, starting from the seed-1 opening state and injecting four graded corn lots:

- `sales.saleableLots` rows (when the lot reaches the slice): US No. 1 → `gradeDiscountRate 0`, `spotQuoteCentsPerUnit 460`; US No. 2 → `0.02`, `451`; `sample` → `0.15`, `391`; `high moisture` → `0.12`, `405`.
- `sales.gradeDiscountLadder` publishes all 33 canonical grades (e.g. `sample 0.15`, `high moisture 0.12`, `US No. 2 0.02`, `US No. 1 0`).
- `sales.elevator` publishes queue/throughput and delivery slots, not per-buyer grain bids.
- `sales.buyerTerms` is `null` on the first observation and remains absent from the budgeted observation after a sale (probe `POST_SALE`), because the 900-char budget prunes it.
- When the injected lots used ids sorting after the four starter lots (`L-001` diesel, `L-002` layer ration, `L-003` straw bedding, `L-004` spare parts), the observation returned **only 1** saleable row while the unbudgeted slice had 4 (`ORIENTATION_COUNTS {"budgeted":1,"unbudgeted":4}`). `boundSalesSlices` trims floor arrays until the 900-char budget is met ([observe-views-slices.ts:183-193](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:183)). The injected grain rows were `null` until their ids were changed to sort first (`L-0001`…).
- Buyer quote via an explicit tool: `manage_markets {"action":"bid","lotId":...}` returns `priceCentsPerUnit 451`, `bidCents 459`, `spreadCentsPerUnit 8`, `enablingTool: "sell_spot"` (probe `BIDS`).

## What works

- For a lot that makes it into the slice, grade, haircut rate, ladder, engine spot quote and the enabling `sell_spot` are all published before the sale.
- `manage_markets action:'bid'` with a lot id anchors to `spotQuoteForLot` and publishes the settleable quote and the next tool.

## What is broken or missing for an agent

1. **The 4-row cap hides harvested grain lots (High).** The seed-1 farm starts with four non-grain inventory lots; any harvested grain lot sorts after them and is silently dropped from `get_observation`. There is no `saleableLotsDropped` counter. An agent relying on the main observation will not see the graded grain it just harvested.
2. **Buyer terms and bids are not in the observation (Medium).** `buyerTerms` is the first slice pruned by the 900-char budget, and per-buyer grain bids live only in separate tools (`get_market_standing`, `get_elevator_matrix`, `manage_markets bid`).
3. **The only pre-sale buyer comparison tool (`get_elevator_matrix`) ignores grade (High).** See [04-buyer-quote.md](04-buyer-quote.md) — it advertises a higher settlement than `settle_elevator` pays.

## Fixes

- In [observe-views.ts](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1596), rank saleable lots by sale-readiness or persona-critical grain first, or exclude zero-value non-saleable consumables from the four-row slice; add a `saleableLotsDropped` count and a `get_inventory` pointer.
- In [observe-views-slices.ts](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:104), keep a compact buyer standing/terms summary in `SALES_SLICE_FLOOR` (or publish a stable pointer to `get_market_standing`).

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **partially working** — grade and price surface only when the lot survives the 4-row cap; buyer terms are not surfaced.

