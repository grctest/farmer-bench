# Stage 3 — Bulk fuel (v4, seed 1)

**Works.** `src/farmbench/engine/machinery.ts#fuelBulkDiscountRate:716` and `fuelDeliveryCostCents:732` provide 2%/5% tiers, the 2,000 L yard cap is enforced, and `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery:513-536` schedules next-morning delivery that settles into diesel inventory. Machine burn draws down refueled tanks with weight uplift (`machinery-system.ts#regimeFuelUplift`).

**Fix landed (partial).** F-05: `FUEL_TANK_RESERVE_L` (`machinery.ts:749`) is no longer dead. `machinery-system.ts:245-259` uses it in the dry-tank test (`tankBefore + FUEL_TANK_RESERVE_L < burnL`) and `machinery-logistics.ts:311,440` expose `fuelReserveL` in results. However, the comment at `machinery-system.ts:247-251` explicitly treats the last 5 L as spendable "pickup dregs", so the protective reserve floor the v3 fix requested is **not** enforced — a moderate residual remains.

**Still broken.** F-04: both `scheduleFuelDelivery` (`machinery-logistics.ts:534`) and `orderYardFuel` (`:595-625`) price diesel from fixed `DIESEL_PRICE_CENTS_PER_L=120` + `FUEL_DELIVERY_FEE_CENTS_PER_L=15` (`machinery.ts:742-744`), ignoring commodity move and `supplyShockPriceMultiplier`. F-06: the funds check at `machinery-logistics.ts:534` uses undiscounted gross while the charge at `machinery.ts:732-733` is discounted.

**Agent impact.** Tier bookkeeping is real; price timing on fuel is not. Source-verified, runtime not re-probed.
