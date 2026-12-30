# Stage 10 — Sale economics by florist grade and bunch price

## Scope

Bunch price (650c reference), grade ladder a/b/c/cull, every outlet uses persisted grade, caller price/grade ignored, freight/cooler/packaging, liens.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `sell_direct` (`florist_direct`, `flower_cull`), `settle_florist_demand`, `get_flower_enterprise_budget`, `sell_spot` (refuses bunches) |
| Reachable | pass | `sell_direct` requires channel `crop_ids` includes `cut_flowers`, lot held in a serviceable cooler, grade accepted |
| Executed | pass | `settledLotPriceCents` applies `GRADE_DISCOUNTS` to the channel quote; `qualityAdjustedPriceCents` |
| Effective | pass | florist_a 0, b 0.08, c 0.22, cull 0.65; cull only accepted by `flower_cull`; caller `priceCents`/`grade` echoed in `ignoredArgs` |
| Observable | pass | `get_market_channels` publishes accepted grades/price premium; budget exposes grade ladder |
| Settled/durable | pass | `sellSpotLot` posts `cash`/`crop_sales`; demand settlements persisted in `extendedSystems.flowerDemand` |
| Repeatable | partial | `settleFloristDemand` culls the unsold remainder of a partially sold lot (F-08) |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `sell_direct` (channels `florist_direct`, `flower_cull`); `settle_florist_demand`; `get_market_channels` | source-verified |
| Schema | `sell_direct {channel, crop, quantity, lotId?}`; `settle_florist_demand {cropId, quantity}` | source-verified |
| Registration | `src/farmbench/tools/registry/market-channels.ts`; `.../diversification.ts` (order 136.6) | source-verified |
| Availability predicate | channel `direct`; `crop_ids`; accepted grades from persisted grade; cooler gate; daily capacity 2,400 (florist) / 900 (cull) bunches | source-verified |
| Handler | `market-channels.ts` `sell_direct`; `settleFloristDemand` | source-verified |
| Engine mutation | `settledLotPriceCents` → `sellSpotLot` → ledger; `extendedSystems.flowerDemand.settlements` | source-verified |
| Scheduler/Night caller | `advanceFlowerEnterpriseNight` (notices only) | source-verified |
| Persisted state/invariants | inventory lots, `flowerDemand.settlements` (unique `yearIndex:cropId:day` key; validated in `invariants-extra.ts#assertMarketAndFlowerSeams`) | source-verified |
| Observation/alert | `FLOWER_SETTLEMENT` notice; budget `revenueCents`/`marginCents`/`demandCapBunches` | source-verified |
| Ledger/NAV | `cash`/`crop_sales` posting; lot value removed from inventory; NAV reads inventory + cash | source-verified |
| Exact symbols | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#qualityAdjustedPriceCents`, `#GRADE_DISCOUNTS`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `#flowerDemandHeadroom`, `#floristDemandCapBunches`, `#FLORIST_DEMAND_MIN_BUNCHES`, `#FLORIST_DEMAND_MAX_BUNCHES`; `src/farmbench/tools/registry/market-channels.ts#sell_direct`; `src/farmbench/engine/direct-channels.ts#channelAcceptsGrade`, `#isCullChannel` | source-verified |

## Detail

- Price chain for `sell_direct`: `channelPrice = basePrice × (1 + premium% × standing/100)` (florist_direct +18%), then `settledLotPriceCents` applies the grade haircut. `florist_direct` accepts a/b/c; `flower_cull` accepts only `cull` at −60% premium.
- Caller control: `grade`, `priceCents`, `price`, `gradeId` are in `ignoredArgs`; `directSaleEffectiveGrade` reads persisted grade (`persistedFlowerSaleGrade` + `flowerLotHoldingFailed`), so cull can never be relabelled a.
- **Demand cap (CF-01 / F-01):** `flowerDemandHeadroom` filters settlements by `cropId` + `yearIndex` only (no day), so the drawn 120–480 bunches is an **annual** headroom, not the "daily" demand `lat.md/flowers.md` describes. One acre can produce ~1,500–6,000 bunches per season; the florist outlet can absorb only 120–480 per year at `florist_direct`, the rest must go to `flower_cull` (−60%) or paid disposal.
- **Partial-sale cull (F-08):** `settleFloristDemand` rewrites the leftover of a partially sold saleable lot to `grade: 'cull'`, destroying its remaining premium value.
- Liens: `lienSaleStatusForLot` blocks pledged lots on both `sell_direct` and `settleFloristDemand` before cash moves.
- `sell_spot`/elevator/futures reject bunch lots via `bushelOnlyLotBlock` / `NON_BUSHEL_LOT_CODE`.

## Status

**Partially effective** — grade pricing is engine-derived and unit-aware; demand-cap and partial-sale mechanics undermine economics (F-01, F-08). Evidence: `source-verified`; runtime not probed.
