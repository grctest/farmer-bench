# Stage 7 — Harvest and sale: eggs, spent hens, meat chickens

**Agent goal:** sell eggs daily, convert spent hens / meat chickens to catalog-priced lots, send surplus birds to processing, and understand settlement and delivery slots.

**Intent:** `lat.md/tool-catalog.md#Markets and logistics`, `lat.md/tool-plumbing.md#Livestock sales and processing`, `lat.md/livestock-systems.md#Movement, processing, and reportables`, `lat.md/events-markets.md#Markets and prices`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md#Food safety`, `lat.md/enterprise-economics.md#Chains and sale paths`.

## Intended behavior

` sell_product` accepts livestock aliases (`eggs`, `spent-hens`, `meat-chicken`) and settles into cash/inventory/livestock_sales entries with residue, certification and welfare multipliers (`lat.md/tool-catalog.md#Markets and logistics`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct:103`). `process_livestock` must mint the cull/meat lots those aliases need (`agent-readiness/implementation-status.md:141-145`). `send_to_processing` must price layers at the `spent-hens` per-head rate, meat species at weight × headcount, and enforce withdrawal/quarantine gates (`lat.md/livestock-systems.md#Movement, processing, and reportables`; `implementation-status.md:89-96`). Premiums must reach cash, not just NAV (`lat.md/enterprise-economics.md#Chains and sale paths`).

## What works now (verified, seed 1)

- **CF-3 FIXED — processor payout is correct.** `send_to_processing` computes a per-head payout in every branch and multiplies by `headCount` exactly once: broiler `weightLb × 0.72 × priceFor('meat-chicken')` (`src/farmbench/tools/registry/markets.ts:1362-1366`), layer `priceFor('spent-hens')` (`:1367-1369`), feedlot/swine at dressing rates (`:1354-1361`), then `payoutCents = payoutPerHead * headCount` (`:1375`). The cull-cow fallback is now only the catch-all for unspecified species (`:1370-1373`). Probe: 10 layers → `basePayoutCents: 1500` (10 × 150¢) → 1,551 after a 1.034 welfare multiplier; 10 un-grown broilers → 100¢ (10 × 10¢ at chick weight). The v1 day-1 "+7.94M¢ cull-cow exploit" is gone.
- **CF-4 FIXED — withdrawal/quarantine gates** are applied before settlement (`markets.ts:1298-1337`; see [stage 5](stage-5-health-and-breeding.md)).
- **CF-6 FIXED — the `spent-hens` / `meat-chicken` sale aliases are no longer dead ends.** `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:740-906`) consumes cull/processing head and mints a catalog-priced lot (`spent-hens` 150¢/head, `meat-chicken` by weight) that `sell_product` accepts. Probe: `process_livestock({ headCount:5, product:'spent-hens' })` → lot `PROC-H-001-0-24-236`, `valueCents: 750`; `sell_product({ product:'spent-hens', qty:5 })` → `OK`, `revenueCents: 776`, cash increased. Caller price overrides are ignored.
- **CF-5 FIXED (exploit closed).** The only way to mint a `spent-hens` lot is the cull/process path; `collect` rejects it (`src/farmbench/tools/livestock/registry-livestock.ts:475-489`).
- **Egg sales settle correctly.** `collect({ product:'eggs' })` mints an `egg`-unit lot (12 per dozen), and `sell_product({ product:'eggs', qty })` removes it and posts cash/inventory/livestock_sales entries with residue testing and reputation (`src/farmbench/tools/livestock/registry-livestock-sales.ts:103-532`). Probe: 5 eggs → `priceCentsPerUnit: 320` (per dozen), `revenueCents: 138`, cash increased.
- `send_to_processing` books a 14-day receivable (`PROC-…`) and removes the sold head (`markets.ts:1414-1456`). Grade-adjusted sale-path helpers exist (`src/farmbench/engine/market-sale-paths.ts:21,47,60,180`).

## What is broken or missing now

**CF-16 (Low, new, still open) — processor slots are not enforced.** `processorDeliverySlots` / `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (`src/farmbench/engine/livestock-processing.ts`; `lat.md/livestock-systems.md#Movement, processing, and reportables`) are advisory. `send_to_processing` (`markets.ts:1263-1469`) has no slot-capacity check, so any head count ships in one call. `manage_livestock({ action:'processor_queue' })` returns a read-only plan (`src/farmbench/tools/livestock/registry-livestock-depth.ts`).

**CF-17 (Low, new, still open) — shell quality never reaches the sale price.** `sellLivestockProduct` prices a lot from catalog base × a generic `productQualityMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:199-202,470,563`) with no `shellQualityPct` input, so the lighting/molt program (`src/farmbench/engine/poultry.ts:267,409`) has no economic payoff at settlement. The v1 note that "the shell-quality mechanic is cosmetic at settlement" remains accurate.

**CF-12 (Medium, partial).** No `sell_product`/processing lever appears in `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:15-142`), so an agent relying on `get_profit_levers` is not pointed at the sale paths.

**n/a — v1 CF-6 framing superseded.** v1 recommended choosing between "mint lots" and "return a redirect"; the current code chose "mint lots" and implemented it. No redirect/dead-end remains.

## Exact fixes

1. Enforce processing capacity: call `processorDeliverySlots(state, clock)` in `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1263`) and reject/queue when `headCount` exceeds remaining daily capacity; test two large shipments in one day.
2. Add an egg-grade multiplier derived from the active layer batch's `shellQualityPct` to `livestockProductLotAmounts` / `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:103,199`), so photoperiod/molt affects revenue.
3. Add `sell_product` / `send_to_processing` / `process_livestock` levers to `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:15`) gated on egg inventory or a cullable herd.
4. Keep the verified CF-3 per-head payout and CF-4 withdrawal gate unchanged; add exploit-gate tests so a fresh farm cannot gain >1M¢ by processing its starting flock.
