# Stage 2 — Bulk tiers (v4)

**Works now (improved).** `FUEL_BULK_DISCOUNT_TIERS` and `fuelBulkDiscountRate` (`src/farmbench/engine/machinery.ts:709-732`) price delivered fuel, and `fuelDeliveryCostCents` (`:732`) is used by the buy path (`src/farmbench/tools/registry/machinery-logistics.ts:535,617`).

**Fixed since v3 (F-02 partial).** Bulk tiers now reach the *dominant* cost: scheduler burn pricing uses `deliveredFuelPriceCentsPerL(burnLitres)` (`src/farmbench/engine/scheduler/index.ts:1162-1174`), so a 5% rebate can lower per-work fuel cost — the v3 "bulk cannot touch the main expense" finding is closed in substance. Residual: the scheduler still posts `fuel`/`cash` rather than crediting an inventory asset, and purchases post `fuel_expense` (two tracks remain).

**Still-open (F-09).** The purchase quote uses hardcoded `DIESEL_PRICE_CENTS_PER_L = 120` (`machinery-logistics.ts:250,534`), not the catalog/macro path. Source-verified, runtime not re-probed.

**Fix.** Unify the cost track on an inventory credit and derive the quote from the catalog; see `findings-and-fixes.md#F-02/#F-09`.
