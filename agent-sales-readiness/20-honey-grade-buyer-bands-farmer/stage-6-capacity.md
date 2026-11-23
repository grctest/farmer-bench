# Stage 6 — Capacity

Capacity must bind the quantity actually sold, not just be a label in a report. **Works for the sale, with observability and design gaps.** The buyer band drives a hard channel cap that rejects an oversized lot at dispatch, and a separate extraction/storage cap physically limits what harvest turns into a saleable lot. Neither cap is visible in observation before the agent commits.

## What works

- `buyerChannelGate` (`src/farmbench/engine/apiary-quality.ts#buyerChannelGate:527-556`) caps `saleableLb = min(quantityLb, channelCapacityLb)` (`:544-549`), returns `BUYER_CHANNEL_CAP` when the request exceeds the cap, and returns `BUYER_SUSPENDED` with `saleableLb: 0` for suspended buyers (`:535-543`). Its default is 500 lb (`:20-21`).
- The sale handler supplies the band-derived cap and enforces the result: 2000/500/100 lb for preferred/reliable/watch, then a `BUYER_SUSPENDED`/`BUYER_CHANNEL_CAP` early return with no ledger or inventory mutation (`src/farmbench/tools/livestock/registry-livestock-sales.ts:466-512`). This is a live dispatcher gate reached from both `sell_product` and `sell_direct` (see stage 7). [[lat.md/marketing-channels#Direct channels]]
- Harvest capacity binds quantity too: `harvestCapacity` (`apiary-quality.ts#harvestCapacity:477-509`) min's honey against extraction and storage ceilings, and `harvestApiaryHoney` uses it to compute `quantityLb` (`registry-apiary-harvest.ts:115-125`), leaves unharvested honey in the supers (`:204`), and returns `CAPACITY_EXCEEDED` while still creating the reduced lot (`:284-300`). Booked ceilings come from `manage_bees action:stand_upkeep` (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts#manageApiaryUpkeep:311-431`). [[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]
- A helper test confirms cap and suspend behaviour (`tests/unit/engine/labour-verification-apiary.test.ts:1008-1015`).

## What is broken or missing for an AI agent

- **Rejection, not partial fill.** An oversized lot returns `BUYER_CHANNEL_CAP` with `saleableLb` and sells nothing (`registry-livestock-sales.ts:499-511`). The agent must guess or probe for the cap; there is no `sell up to cap` behaviour. `markets` is in `DRY_RUN_DOMAINS` (`src/farmbench/tools/registry.ts:191-202`), so a capped preview is possible, but no tool or observation tells the agent to use it.
- **The cap is a literal in the tool handler.** `registry-livestock-sales.ts:480-486` duplicates tier values that exist nowhere in `BuyerStanding` (`apiary-quality.ts:218-223`) or the catalog ([[lat.md/catalog-domains#Products, markets, and finance]]), and the gate's own `channelCapacityLb` fallback is a different 500 lb (`:544`). [[lat.md/validity#Calibration and performance]]
- **No pre-sale visibility.** `buildObservation` shows only the band string (`src/farmbench/engine/observe.ts:760`); `get_apiary_quality` shows grade/score/band but no `channelCapacityLb` or `saleableLb` (`foundation.ts:381-424`). The agent cannot plan lot size from reads; it can only read the cap after a failed sale.
- **Worst-band aggregation across the apiary.** The handler picks the worst band across all colonies (`registry-livestock-sales.ts:467-479`), so one suspended colony blocks all honey sales even if the lot came from a preferred colony; capacity is not lot-scoped. [[lat.md/livestock#Apiary]]
- **Only the unit helper is tested.** The test named "still caps and suspends on the sale path" calls `buyerChannelGate` directly (`tests/unit/engine/labour-verification-apiary.test.ts:1008-1015`); it does not invoke `sell_product`, so it does not prove the binding at `:487-511`.

## How to fix

1. Persist `channelCapacityLb` on `BuyerStanding` / `ApiaryBuyerStandingState` (`apiary-quality.ts:218-223`, `bees.ts:100-109`) and read it in both `buyerChannelGate` (`:544`) and the sale handler (`registry-livestock-sales.ts:480-486`); publish it in observation and `get_apiary_quality`.
2. Optionally add a `fillToCap` argument so an oversized request sells `saleableLb` and reports the remainder, instead of an all-or-nothing rejection (`:499-511`).
3. Scope band selection to the colonies that produced the lot selected from inventory, rather than `Math.min` over `state.apiary` (`:467-479`).
4. Add a dispatcher-level test through `sell_product` that sends `qty > cap` and asserts `BUYER_CHANNEL_CAP`, unchanged cash, and that a subsequent `qty <= cap` sale settles.

## Evidence

Source-verified: `apiary-quality.ts:20-21,218-223,477-509,527-556`; `registry-livestock-sales.ts:466-512`; `registry-apiary-harvest.ts:115-125,204,284-300`; `registry-apiary-upkeep.ts#manageApiaryUpkeep:311-431`; `observe.ts:749-763`; `foundation.ts:381-424`; `registry.ts:191-202`; `tests/unit/engine/labour-verification-apiary.test.ts:1008-1015`. The fixed-seed probe aborted before any sale (F-10), so caps were verified from source only.
