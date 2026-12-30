# Stage 10 — Sale economics by florist grade and bunch price

**Stage verdict:** Partially functional (F-07 Medium).
**Evidence class:** source-verified. No runtime probe.

## Scope

Verify every flower outlet settles bunch truth × per-bunch price × persisted
grade, grade a > b > c, no caller price/grade, and no bushel/lb conversion.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Direct channel | `sell_direct` (`src/farmbench/tools/registry/market-channels.ts`) → channel `florist_direct` (`src/farmbench/catalog/data/markets/markets.json`: 18% premium, 2,400 bunches/day, morning slot, grades `florist_a/b/c`, 2 min/bunch) and `flower_cull` (−60%, 900/day, cull only) | source-verified |
| Dedicated route | `settle_florist_demand` (`src/farmbench/tools/registry/diversification.ts`) → `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`; annual cap 120–480 bunches per crop-year (F-07) | source-verified |
| Price authority | `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`) + `GRADE_DISCOUNTS` (`src/farmbench/engine/grade-discounts.ts`): `florist_a 0`, `b 0.08`, `c 0.22`, `cull 0.65`; market quote per bunch from `src/farmbench/engine/markets.ts#marketPriceForLot` (base 900 c/bunch) | source-verified |
| Grade reads | `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` (worst of stamped grade + decayed snapshot); `flowerLotHoldingFailed` → cull | source-verified |
| Caller attrs | `ignoredArgs` include `grade`, `gradeId`, price aliases on both `sell_direct` and `settle_florist_demand`; prices are engine-derived | source-verified |
| Cooling gate | `flowerLotCoolingGate` enforced in `sell_direct` (before sale) and in `settleFloristDemand` (COOLING_REQUIRED) | source-verified |
| Unit gate | `sell_spot` refuses flower lots with `NON_BUSHEL_LOT`; `oil_crush` only accepts `sunflower` in lb; a lot cannot be relabelled into a non-flower channel | source-verified |
| Capacity | `sell_direct` day-scoped per-channel daily capacity (2,400 bunches for `florist_direct`) | source-verified |
| Contract | recurring `florist_recurring` specialty programme: per-bunch premium 18 c, delivery slots, grade certificate + variety evidence, shortfall 15 c/bunch (`src/farmbench/engine/specialty-contracts.ts`) | source-verified |
| Fees / chain | packaging provenance + cooler setpoints via `src/farmbench/tools/registry/markets-specialty.ts#saleConditionProvenance`; channel labour cost `directLabourCostCents`; liens via `lienSaleStatusForLot` | source-verified |
| Ledger / NAV | `sellSpotLot` posts `cash` debit / `crop_sales` credit; `flowerEnterpriseBudget` aggregates revenue/postings | source-verified |

## Verified reality

- Every outlet prices a bunch lot per bunch through the same graded quote;
  grade a > b > c > cull, and a cull lot cannot enter the florist channel.
- Caller-supplied price/grade cannot move cash.
- A bunch lot cannot be sold through a bushel/pound outlet.
- The annual `settle_florist_demand` cap is far below production (F-07).

## Finding

- F-07 (Medium) — demand cap vs production scale.
