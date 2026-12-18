# Stage 7 - Milk and block

**Persona objective:** understand exactly why a milking or sale is blocked, and have a lawful, priced way to clear each block. A block that cannot be cleared is a dead end; a block that clears for free is a hole.

**Docs read:** `lat.md/livestock.md` (Herds, Herd detail and withdrawal chain, Dairy and processing), `lat.md/livestock-systems.md` (Disease and health, Clinical sickness sale hold), `lat.md/compliance-trade.md` (Shared outlet refusals, Food safety).

## Documented intent

`milkAndBlock` is the milking outcome with sale blocking: withdrawal, warm-tank temperature, or high SCC (`lat.md/livestock.md`). The shared outlet gate derives grade, SCC discount and dump share once for the processor and every alternate outlet; caller overrides are ignored and a refused load pays zero at a posted disposal cost (`lat.md/compliance-trade.md`).

## Traced chain

```
manage_livestock collect -> collectLivestock
  checkLivestockSaleAllowed(herd.id, treatments, ticks)        // herd-wide, no animalIds
  saleGateForHerd(herd, treatments, ticks, rawIds)              // per-cow scope
  milkAndBlock({daysInMilk, peakYield, SCC, mastitis}, {withdrawalActive, tankTempC, sccLimit: 400})
  milkComponentPricing -> persisted on lot
sell_product -> sellLivestockProduct
  livestockProductGateBlock -> milkHoldStatus + livestockSaleGate
  milkOutletBlock (grade, SCC discount, dump share, lot block)
  milkAndBlock (withdrawalActive = any dairy herd with withdrawal, tankTempC, sccLimit 400)
  milkPricing -> revenue
livestock-detail-tick.ts#dairyPerCow (milk_test / observability reads)
  milkAndBlock per cow
```

## What works

- One block function owns the three documented reasons (`WITHDRAWAL`, `TEMPERATURE`, `SCC`) and the same thresholds are used by collect, sale and the per-cow read.
- HPAI milk hold (`milkHoldStatus`) blocks both collect and sale, with remaining ticks published.
- Product-spill quarantine is persisted on the lot and the herd, and the shared lot gate refuses it at every outlet.
- Withdrawal blocks name the treatment and countdown, and `treat_mastitis` posts a real withdrawal.

## What is broken

1. **The per-cow withdrawal scope is unreachable at collect.** The first `checkLivestockSaleAllowed` is herd-wide (no `animalIds`), so any outstanding treatment returns `WITHDRAWAL_BLOCKED` before the per-cow `saleGateForHerd(..., rawIds)` that the comment says scopes the batch. Selecting clean cows cannot get milk from them. See F-07.
2. **One treated herd blocks all milk at sale.** `withdrawalActive` is `welfareHerds.some(...)`, not scoped to the source herd ids of the sold lots, even though each lot carries `origin.herdId` and `lotWithdrawalProbe` already exists for residue. See F-08.
3. **The spill notice names a non-existent action.** `createDairyProductSpill` emits `enablingTool: 'manage_livestock action=clean_spill'`, but `MANAGE_LIVESTOCK_ACTIONS` has no `clean_spill` (it has `clean_incident`); `clean_spill` is a `manage_dairy` action. Worse, `manage_dairy clean_spill` only reduces the herd incident severity - it does **not** clear the lot's `productSpill` stamp or its quarantine; only `cleanDairyProductSpill` does, and it runs from the machinery Night pass when the machine spill is cleaned. See F-12.
4. **Duplicate block authorities.** `milkOutletBlock` (SCC reject at 750k, dump share) and `milkAndBlock` (SCC at 400k, temperature at 4 C) both run in the sale; the second makes the first's SCC reject unreachable (F-06).
5. **`milkAndBlock`'s positive output is discarded at sale.** The handler computes `dailyMilkKg`, `missedMilkingFactor` and `dumpedKg` only to throw them away; only `saleBlocked`/`blockReason` are read. At collect only the block reason is read too. The "milk" half is live only in `dairyPerCow` reads.
6. **Blocked collect silently discards milk.** On a withdrawal/SCC/temperature block, `collectLivestock` decrements the herd product units with no `dumpedMilkLossCents` posting, so the loss is invisible in the books (only a full Night tank dump posts a loss). See F-19.

## Fixes

- Pass the selected `animalIds` (or the clean-cow set) into the first withdrawal check, or delete the duplicate herd-wide check and let `saleGateForHerd` be the one gate.
- Scope the sale-side withdrawal to the sold lots' source herd ids.
- Fix the spill hint to the real tool/action, and make one cleanup authority clear both the herd incident and the lot stamp (or have `manage_dairy clean_spill` call `cleanDairyProductSpill`).
- Collapse the SCC/temperature checks into one ladder (F-06).
- Either use `milkAndBlock.milkKg/dumpedKg` or remove them from the sale call.
- Post a priced loss (or a notice with the foregone cents) when collect dumps milk.
