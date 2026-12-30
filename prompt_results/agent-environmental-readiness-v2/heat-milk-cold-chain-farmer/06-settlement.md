# 06 — Settlement: milk sales, revenue and the realised cost of dumps

**Stage goal:** the cold chain settles into real cash and real losses, and the agent can see both.

## The settlement path

1. **Production accrues on the herd.** `productUnits` grows each tick via `productUnitsPerHead` (scaled by `1 - dumpShare`). Milk is capped at the bound tank's 2,000 L (~4,542 lb); `thermallyStressed` clamps `productUnits` to `milkLitresToUnits(tankCapacityL)` (`livestock-tick.ts` ~585).
2. **Collect → inventory lot.** `manage_livestock action=collect product=milk` (`registry-livestock.ts#collectLivestock`) gates withdrawal/SCC/tank, decrements the bucket, and books a ledger-neutral `inventory` debit / `livestock_sales` credit for the collected lot (`LIV-<herd>-<year>-<day>-<phase>-<n>`).
3. **Sale → cash.** `sell_product productId=milk` (`registry-livestock-sales.ts#sellLivestockProduct`) resolves the lot at `milkOutletBlock` (dump share, SCC, outlet ceiling), then:
   - `revenue = base × min(netMultiplier, milkPayableCeiling)`;
   - `revenue ×= (1 - tankDumpShare)`;
   - `revenue ×= (1 - milkSpoilageShare(tankTempC, 24 × daysUncollected))`;
   - the sale settles the inventory lot into cash.
4. **Dump → loss.** On a night full dump (`dumpShare >= 1`) `finalizeHerdTick` posts `losses` debit / `livestock_sales` credit `dumpedMilkLossCents(heldUnits)` and zeroes the bucket. No cash moves.

## Measured settlement (runtime-probed, seed `1`)

- One day of production for a 12-cow herd on day 1: **935 lb** collected and sold for **18,066 cents** (~19.3 ¢/lb, the Class III base × component/SCC multipliers).
- A full night dump at 9 °C with 1,200 units posted a `losses` debit of 1,200 × `dumpedMilkLossCents(1)` (probe unit value 38 ¢ → ~$456) and set `productUnits: 0`; `finance.cashCents` was unchanged.
- Warm-tank settlement is graded: at 6.9 °C (`dumpShare 0.58`) the sale pays 42% of the clean price, and `milkSpoilageShare` adds a further hourly decay for uncollected days.
- The uncovered `resolve_night_emergency kind=cooler_failure` path posted **76 ¢** of loss for **1,500 units** destroyed (two 38 ¢ lines) — a fabricated, under-booked settlement (F1).

## What works

- The real sale path (collect → sell) implements the full quality/price chain with no caller overrides and books the result into the ledger.
- The night full dump posts a real ledger loss and zeroes the milk, so the cold chain changes the farm's accounts and not just a display.
- `milkSpoilageShare` prices time-in-tank on top of the dump share, so an agent that leaves a warm load loses more each day.
- The processor and all alternate outlets share `milkOutletBlock`, so a warm load cannot be routed around the discount.

## What is broken or misleading

1. **The night-emergency settlement is fabricated** (High, F1): fixed 1-unit loss per dairy herd while zeroing the whole bucket, and no guard that an event is active. This is the single largest settlement defect in the cold chain.
2. **Collect settlement drops the milk silently** (Medium, F4): `COOLER_FAILURE`/`SCC_DUMPED` at collect decrements `productUnits` with **no** `losses` ledger entry, so the books understate the cost when the agent collects a warm tank.
3. **The milk pile-up at the tank cap is lossy but unlogged.** At the 2,000 L clamp, production above the cap is discarded by `thermallyStressed` with no ledger trace (probe: 4,541 units held while daily production continued). An agent that does not collect keeps "losing" milk invisibly.
4. **The dump loss over-states the milk price ~2.2×** (Medium, F12). `dumpedMilkLossCents` builds a per-kg base (`classIiiBase × 2.20462 / 100`) and multiplies it by pounds; probe gave 38 ¢/unit versus a ~19.3 ¢/lb catalog sale price.

## Verdict for this stage

**The sale and night-dump settlement are real and correct for the cold chain; the collect and night-emergency paths are the ledger holes.**

**Evidence:** `source-verified` + `runtime-probed`.

