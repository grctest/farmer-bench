# Stage 7 — Sale

## Intended behavior (design docs)

`lat.md/livestock.md#Dairy and processing` and `lat.md/tool-plumbing#Livestock sales and processing` document `sell_product` aliases and `send_to_processing`. `lat.md/livestock-systems#Movement, processing, and reportables` documents auction fees, processor daily capacity, movement certificates and standstill. `lat.md/enterprise-economics#Chains and sale paths` and `lat.md/compliance-trade#Food safety` document grade-adjusted settlement, residue/withdrawal gates and welfare pricing.

## What works now

- **All five advertised cattle sale aliases settle (v1 F4 fixed).** `process_livestock` consumes live head, enforces quarantine/withdrawal/sale gate, prices from the catalog, posts a balanced ledger entry and mints a saleable lot (`src/farmbench/tools/registry/animal-care.ts:761-907`). Probe: `process_livestock {herdId:'H-002', product:'cull-cow'}` minted lot `PROC-H-002-0-2-11` and `sell_product {product:'cull-cow', quantity:1}` settled 148,680c cash with `residueTested:true` and `welfareMultiplier:1.062`.
- **Milk sale settles real cash** with component/SCC pricing applied once (stage 5).
- **`send_to_processing` is no longer a pricing free-for-all.** It enforces quarantine, withdrawal and per-head `saleGateForHerd`, applies welfare/transport multipliers, checks a persisted daily processor-capacity counter (`processorDeliveryUsage`) via `processorDeliverySlots`, and books a 14-day receivable (`src/farmbench/tools/registry/markets.ts:1363-1612`). The v1 caller-price exploit is gone.
- `manageProcessorQueue` is exposed (`markets.ts:1656`) as a read of processor delivery slots; `registry-livestock-depth.ts` still holds the richer `auction`/`processor_delivery` depth handlers with `auctionFeeSchedule`, `arrivalStandstill` and `appendHerdMovement`.

## What is broken / missing now

1. **F7/F19 residual: `send_to_processing` bypasses fees, standstill and movement records.** In `markets.ts:1363-1612` there is no call to `auctionFeeSchedule`/commission/yardage, `arrivalStandstill`, `issueMovementCertificate` or `appendHerdMovement`; those live only in `registry-livestock-depth.ts:149-320,349-430`. The welfare floor, per-head sale gate and capacity are enforced, but the documented auction commission and arrival standstill never gate the primary head-sale path. `sellLivestockProduct` likewise skips movement certificate/standstill checks.
2. **F7 residual: `manageProcessorQueue` does not report used capacity.** It derives a slot plan from `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (500) via `processorDeliverySlots`, but the persisted `processorDeliveryUsage` counter written by `send_to_processing` is not read there, so a queue read cannot show that today's slots are consumed. Against herd caps of 40-60 head, capacity can never fill anyway.
3. **NEW N5: `send_to_processing` selects the herd by `species`, not `herdId`.** `species = stringArg(input,'species')` drives the `findIndex` (`markets.ts:1371-1382`); the probe passing only `herdId` returned `INSUFFICIENT_INVENTORY {species:'', headCount:2}`. The `description` never names `species`, and there is no alias from `herdId`.
4. **F20 residual: residue and welfare species maps disagree.** `food-safety.ts#PRODUCT_RESIDUE_SPECIES` maps `cull-cow -> ['dairy_cow','beef_cow_calf']`, while `registry-livestock-sales.ts#speciesForLivestockProduct` maps `cull-cow -> 'beef_cow_calf'` only (`food-safety.ts:27-35`, `registry-livestock-sales.ts:58-73`), so a dairy-cow cull can pass the residue species check but fail/differ in the welfare herd filter. The fine itself is now posted to the ledger (`registry-livestock-sales.ts:284-302`), so the v1 "provisional fine" part of F20 is fixed.
5. **`send_to_processing` pays a 14-day receivable, not cash.** This is intended and now documented in the description, but a cattle agent must keep cash liquidity for 14 days; there is no receivable-financing tool in the cattle loop.

## Exact fixes

- Delegate `send_to_processing` to the `processor_delivery` depth handler (or call `auctionFeeSchedule`, `arrivalStandstill`, `issueMovementCertificate` and `appendHerdMovement` from `markets.ts`), and add the same movement-certificate/standstill checks to `sellLivestockProduct` (F7/F19).
- Have `manageProcessorQueue` read `processorDeliveryUsage[year-day]` and report `usedToday`/`remainingToday` (F7).
- Add `species` to the `send_to_processing` description/schema and accept `herdId` as an alternative that resolves the herd's `speciesId` (N5).
- Align `PRODUCT_RESIDUE_SPECIES` with `speciesForLivestockProduct` (or document why the residue check is intentionally broader) (F20).
