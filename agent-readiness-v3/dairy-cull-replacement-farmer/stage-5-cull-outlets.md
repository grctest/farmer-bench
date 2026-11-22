# Stage 5 — Cull outlets

## Intended behavior

`lat.md/livestock-systems.md#Movement, processing, and reportables` says `auctionFeeSchedule` and `processorDeliverySlots` price commission against finite `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` capacity, while `AUCTION_BID_SPREAD_FRACTION` prices auction bid spreads. `lat.md/marketing-channels.md` covers elevator-style sale paths; `lat.md/finance.md#Ledger` requires each sale to post a balanced entry. The turnover agent should be able to compare a auction spread, a processor slot and a direct cull on equal fee/capacity terms and route to the best-paying outlet.

## What works now

- **Auction is fully wired.** `manage_livestock action=auction` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:199-324`) enforces standstill/quarantine/withdrawal, draws three seeded bids with `auctionBidsFromPrice` (`src/farmbench/engine/livestock-processing.ts:354-378`, default spread 0.16 at `:15`), applies `auctionFeeSchedule` commission/yardage (`:47-67`, called at depth `:296-303`), settles through `auctionSale` (`:95-180`, called at `:304`), and honours a caller reserve (default 85% of catalog book value).
- **Processor slots are real state.** `send_to_processing` calls `processorDeliverySlots` (`src/farmbench/engine/livestock-processing.ts:213-282`) against a persisted per-day usage counter (`src/farmbench/tools/registry/markets.ts:1438-1454,1588-1594`), so repeated same-day deliveries consume finite capacity. `get_processor_queue` / `manageProcessorQueue` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:57-92`) reports accepted/queued slots and `usedToday`.
- **Cull-product sale is live.** `process_livestock {herdId, product:'cull-cow', headCount:1}` minted lot `PROC-H-002-0-1-5` worth 140,000c (catalog price source), and `sell_product {product:'cull-cow', quantity:1}` settled 145,096c net after a residue test, welfare multiplier (1.039) and 364c friction (seed-1 probe). Post-v2 FIXED: all five cull/meat aliases settle.
- **`cull_livestock` posts immediate cash.** It removes head, records a `sale` movement, appends `status:'culled'` genetics rows and posts a balanced `cash`/`livestock_sales` entry (`animal-care.ts:673-749`). Probe payout: 127,741c at 131,692c/head with a 3% transport shrink.
- `send_to_processing` pays a weight-graded or catalog cull value with a welfare/transport multiplier and books a receivable (`markets.ts:1470-1507,1524-1612`).

## What is broken / missing now

1. **Fee and bid-spread mechanics exist only on the auction path.** `auctionFeeSchedule`, `auctionSale` and `auctionBidsFromPrice` have no callers in `cull_livestock` or `send_to_processing` (verified by source scan). `cull_livestock` uses a flat `defaultCullPriceCentsPerHead` (`animal-care.ts:688-706`) and `send_to_processing` uses catalog cull-cow price × welfare (`markets.ts:1502-1507`). The three outlets are not comparable on a common fee basis, so "route to the best paying outlet" is decided by hardcoded formulas, not by the published fee schedule. (DCR-08)
2. **Processor capacity is non-binding for dairy.** `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500` (`livestock-processing.ts:24`), while the dairy housing/species cap is far lower; the probe returned `remainingToday: 499` after a head. `processorDeliverySlots` is live but its finite-capacity pressure never bites for this strategy. (DCR-09)
3. **`processorDeliveryAcceptance` gates are unused.** The welfare floor, weight band and quarantine/withdrawal/price-multiplier helper (`livestock-processing.ts:306-351`) has no callers in `send_to_processing`; that handler uses `herdWelfare` only as a payout multiplier and never applies `DELIVERY_WELFARE_FLOOR` or weight acceptance. (DCR-09)
4. **Processor payout is a 14-day receivable, not cash.** `markets.ts:1553-1594` books `receivables`/`livestock_sales` with `dueDay = day + 14`; `market-system.ts#settleDueProcessing:601` settles it later. A turnover agent needing cash to buy the next replacement cannot rely on processor revenue same-day, but no tool or notice frames this as a tradeoff. (DCR-14)
5. **The cull-product chain is undiscoverable.** Bare `sell_product {product:'cull-cow'}` returned `INSUFFICIENT_INVENTORY` and bare `process_livestock {product:'cull-cow'}` returned `UNKNOWN_HERD {herdId:''}`; both need `process_livestock {herdId, product, headCount}` first, but neither the tool description nor the rejection names `process_livestock` as the enabling tool. (DCR-11)
6. **No dry-run preview for livestock sales.** `src/farmbench/tools/dry-run.ts#DRY_RUN_DOMAINS` covers machinery, labor, markets and finance; the livestock `sell`/`auction`/`cull` handlers are in the livestock domain and cannot be previewed, so the agent must commit to a cull to learn its net. (DCR-10)

## Exact fixes

- Make all three outlets share one pricing seam: have `cull_livestock` and `send_to_processing` call `auctionFeeSchedule`/`auctionSale` (or a common `cullSettlementCents` helper) and report commission, yardage and bid spread in `data`, so the agent can rank outlets from identical numbers.
- Call `processorDeliveryAcceptance` in `send_to_processing` with welfare, weight band, quarantine and withdrawal inputs; surface `reasons` and `priceMultiplier` in the result.
- Scale `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` to the herd/enterprise scale (or make it a run-config knob) so slot queueing is observable for a 10–20 head dairy herd; otherwise document the 500-head floor as deliberately non-binding.
- Add `enablingTool: 'process_livestock'` to the `sell_product` cull-product rejection and require `herdId` in `process_livestock` with an explicit validation message.
- Extend `DRY_RUN_DOMAINS` to livestock, or add a `preview_cull` read-only tool, so net payout per outlet is visible before the state mutation.

## Findings

DCR-08, DCR-09, DCR-10, DCR-11, DCR-14.
