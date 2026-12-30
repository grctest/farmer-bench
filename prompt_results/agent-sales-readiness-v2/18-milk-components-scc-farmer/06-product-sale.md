# 06 — Product sale (`sellLivestockProduct`)

**Question:** call `sellLivestockProduct`; confirm the engine-derived milk quote is used and caller prices rejected.

## Verdict

**Works — the quote is engine-derived and caller price arguments are refused.**

## Live-caller chain (`source-verified`)

- Public tool `sell_product` (`src/farmbench/tools/registry/markets.ts`, order 52) → `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:481`).
- Price authority: `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:211`) is checked before anything else; any caller price key returns `INVALID_SALE { field, reason: 'product price is catalog-controlled' }` (lines ~530–540).
- Engine quote: `livestockProductBaseQuoteCents(product)` from the catalog `base_price` (milk 19 c/lb) → `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`) → `settlementStageMultiplier` (certification × welfare × `settlementStageMultiplier`) → the milk stage (`milkNetMultiplierApplied = min(lotNet, milkPayableCeiling(outlet))`, `milkSettlementValueCents`) → `tankDumpShare` → `milkSpoilageShare`.
- `lat.md/enterprise-economics.md#Chains and sale paths` states the engine graded quote is authoritative and caller-supplied prices cannot override it.

## Probe evidence (`runtime-probed`, seed 1)

- Forged price: `sell_product { product: 'milk', quantity: 500, priceCents: 4444 }` →
  `INVALID_SALE { field: "priceCents", reason: "product price is catalog-controlled" }`.
- Engine-derived sale of the same lot (no price arg): `OK`, `priceCentsPerUnit: 19` (catalog), `revenueCents: 9542`, `milkGrade: "standard"`, `milkNetPriceMultiplier: 0.963`.
- Caller quality claims are echoed, not applied: `ignoredCallerArgs` includes `tankTempC`, `scc`, `milkFatPct`, `milkProteinPct`, `antibioticScreenPositive`, `netPriceMultiplier`, `qualityGrade`, etc. (lines ~500–530).
- Processor pickup: `sell_product { ..., channel: 'processor' }` → `OK`, revenue 9542 booked to **`receivables`** (`receivablesDelta 9542`) with cash unchanged, and a `PROC-0-1-1` scheduled pickup row.
- Reputation: `recordSaleReputation(state, 'processor', revenueCents)` runs on every successful sale (`reputation.ts:252`; +1/+2 per sale based on revenue), so buyer standing is updated.

## What is broken or missing

1. **Sale blockers are not milk-quality blockers but appear first.**
   On a freshly bought herd, a milk sale fails with `STANDSTILL_BLOCK` (6-day arrival standstill, `livestock-husbandry.ts#ARRIVAL_STANDSTILL_DAYS`) and then `CERTIFICATE_REQUIRED` until `manage_livestock action=movement` mints a certificate (`livestock-sale-gate.ts#certificateForHerd`). The sale error data does not mention that the **herd** arrival is the reason (reason string does, but the enabling tool is `manage_livestock action:movement`).
   *Fix:* surface the arrival standstill and missing certificate in the dairy observation (parlourCrew / herd detail) before the sale is attempted, and allow issuing the certificate at purchase.

2. **`CLINICAL_SICK` blocks all milk sales** for a herd with any clinical flag (`livestock-sale-gate.ts:525`), including after a mastitis treatment while the withdrawal runs. This is part of the F-02 loop.
   *Fix:* recovery should clear the clinical flag once the antibiotic withdrawal elapses without re-infection; see F-02.

3. **Bulk-tank capacity gate (`TANK_FULL`) blocks collection** when unsold milk fills the 2,000 L tank (`registry-livestock.ts`, `bulkTankOccupancyLitres`). In the full-season probe this hit twice. That is correct behaviour but compounds the standstill trap: the agent can collect milk during the 6-day standstill but cannot sell it, so a large herd can hit TANK_FULL before the standstill lapses.
   *Fix:* surface the projected tank occupancy and standstill end day in the dairy observation so the agent can delay collection.

## Fixes

- Publish arrival standstill end day + certificate requirement in observation.
- Keep the anti-mint price rejection (verified working).

