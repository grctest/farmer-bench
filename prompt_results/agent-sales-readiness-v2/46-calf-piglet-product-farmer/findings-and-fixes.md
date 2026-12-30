# Findings and fixes

Re-derived from current source and fixed-seed (`--seed 1`) dispatcher probes on 2026-12-29 for `prompts/sales-prompts/46-calf-piglet-product-farmer.md`.

Every finding cites a source file/symbol with its live-caller chain or a saved probe under `probes/`.

## Summary

| Id | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | High | `sales.saleableLots` drops young-stock lots (4-lot cap) and misquotes them at 1¢ | `probe-observation.ts` |
| F-02 | High | Grade is computed over all matching lots, so an unsold low-grade lot discounts the sale | `probe-grade.ts` |
| F-03 | Medium | Per-herd `weanedHead` / mapped sale product id are not published | `probe-observation.ts` |
| F-04 | Medium | No young-stock sale opportunity/enabling-tool hint; `livestock_processing` points at a different outlet | `probe-observation.ts` |
| F-05 | Medium | `hatchery-chick`, `semen-straw`, `manure` unmapped; `weaned_lamb` / `weaned_piglet` are dead mapping entries | `probe-catalog.ts` |
| F-06 | Low | Spot-sale friction reduces livestock proceeds and is undocumented for livestock | `probe-loop.ts` |
| F-07 | Low | Sow herd can wean to `piglet` (species-only role resolution) | source trace |
| F-08 | Medium | Weaned premium is not recovered at flat catalog price for beef-calf (book 930,000¢ vs rev 900,000¢) | `probe-loop.ts` |
| F-09 | Blocker | Full 365-day season not run; 11-tick capped run only | `probe-season-capped.ts` |

## F-01 — High — Saleable-lot observation hides and misquotes young stock

- **Evidence**: `probes/probe-observation.ts` output. With `beef-calf` and `piglet` lots in inventory, `get_observation.sales.saleableLots` contains only the `beef-calf` lot (the 900-character `boundSalesSlices` budget trims the piglet row), and with default ids the 4 starter lots fill `SALES_SLICE_LIMIT = 4` so both young-stock lots are dropped. The shown `beef-calf` lot reports `basePriceCentsPerUnit: 0`, `netQuoteCentsPerUnit: 1`, `spotQuoteCentsPerUnit: 0`, while the same lot actually sells for 150,000¢/head.
- **Source chain**: `src/farmbench/engine/observe.ts#buildObservation` → `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 1574) → `saleable` slice at line 1596 → `SALES_SLICE_LIMIT` and `SALES_SLICE_CHAR_BUDGET` (`src/farmbench/engine/observe-views-slices.ts:109-114`) → `boundSalesSlices` trims floor rows to one. Quote at lines 1632-1652 uses `finishedGoodPriceCentsPerKg(...) ?? market?.pricesCents[lot.productId] ?? 0`; livestock products are absent from `state.market.pricesCents`.
- **Fix**:
  - In `buildSalesObservationSlices`, detect `isMappedLivestockProduct(lot.productId)` and quote with `livestockProductBaseQuoteCents(product)` + `settledLotPriceCents` (the same authority `sellLivestockProduct` uses), instead of the crop market register.
  - Sort or prioritise saleable livestock lots ahead of generic inventory in the 4-lot slice, or raise the limit for distinct product families.
  - Add a test asserting the observation quote equals the settled `priceCentsPerUnit` for a beef-calf lot.

## F-02 — High — Grade of unsold lots contaminates the price

- **Evidence**: `probes/probe-grade.ts` output. With a grade-A and a grade-C `beef-calf` lot in inventory, selling 2 head from the A lot pays `108000` (the C price) and reports `productQualityMultiplier: 0.72`; a second sale also pays `108000`.
- **Source chain**: `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:481`) → `settledLotGrade = worstGrade(lots.map(...))` at lines 731-756 → `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:645`) → `gradeMultiplier` (line 930). `lots` is every inventory lot of the product, not only the quantity being consumed; `lotId` is ignored at line 532.
- **Fix**: compute the worst grade over only the lots actually consumed by `quantity` (walk `lots` in allocation order and take the consumed slice), or honour an explicit `lotId` and filter both the grade and quantity to that lot. Add a regression test: A + C lots, sell 2 from A, expect 150,000¢/head.

## F-03 — Medium — Per-herd weaned state is not observable

- **Evidence**: `probes/probe-observation.ts`. A herd with `weanedHead: 6` produces only the scalar `weanedHeadPremiumCents: 30000` in an extras block; `get_herd_status` omits `weanedHead`; no `saleProductId` appears anywhere.
- **Source chain**: `HerdObservation`/`buildObservation` (`src/farmbench/engine/observe.ts`); `get_herd_status` projection in `src/farmbench/tools/livestock/registry-livestock.ts`.
- **Fix**: add `weanedHead` and `weanedSaleProductId` (from `weanedSaleProductId(herd.speciesId)`) to `HerdObservation` and the `get_herd_status` payload.

## F-04 — Medium — No young-stock opportunity or enabling-tool hint

- **Evidence**: `probes/probe-observation.ts`. `opportunities` contains `livestock_processing → send_to_processing`, which is the carcass/cull outlet, not `process_livestock`; no lever names `wean` or `sell_product` for young stock.
- **Source chain**: `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` and `opportunityAvailabilityReport`, surfaced via `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts`).
- **Fix**: add a `young_stock_sale` opportunity whose `enablingTool` chain is `manage_livestock (action=wean)` → `process_livestock` → `sell_product`, with the species→product mapping in its description.

## F-05 — Medium — Catalog/mapping coverage gaps

- **Evidence**: `probes/probe-catalog.ts`. `isMappedLivestockProduct` is false for `hatchery-chick`, `semen-straw`, `manure`; a `sell_product` call on `hatchery-chick` returns `INVALID_SALE { reason: 'catalogued livestock product has no source species mapping' }`. `weaned_lamb` and `weaned_piglet` are mapped in `speciesForLivestockProduct` but absent from the catalog.
- **Source chain**: `src/farmbench/catalog/data/products/livestock.json`; `speciesForLivestockProduct` (`registry-livestock-sales.ts:148`); `isMappedLivestockProduct` (line 196).
- **Fix**: either add explicit non-animal/unsellable exemptions for `hatchery-chick`, `semen-straw`, `manure` with a clear `NOT_FOR_SALE` code, or wire a real producer/outlet; delete the dead `weaned_lamb` / `weaned_piglet` cases.

## F-06 — Low — Undocumented spot-sale friction on livestock

- **Evidence**: `probes/probe-loop.ts`. Gross 950,000¢ → cash delta 947,625¢ (2,375¢ friction) through `sell_product`; calling `sellLivestockProduct` directly does not apply it.
- **Source chain**: `src/farmbench/tools/registry/markets.ts` lines 1545-1565 (`spotSaleFrictionCents`) after `sellLivestockProduct`; `lat.md/enterprise-economics.md#Chains and sale paths` does not mention it for livestock.
- **Fix**: document the friction in the chains section, or exempt catalog-priced livestock products from spot friction so the quoted price is the paid price.

## F-07 — Low — Sow herd can map to `piglet`

- **Evidence**: source trace. `weanFollowup` (`registry-livestock-followups.ts:1498`) calls `weanedSaleProductId(herd.speciesId)`; `weanedSaleProductId('swine')` (`livestock-growth.ts:269`) resolves the role via `resolveLivestockRoleBaseline('swine')` → `swine_finish` → `piglet`, ignoring `herd.sowHead`.
- **Fix**: call `livestockRoleForHerd(herd)` before `weanedSaleProductId` and return `null` for `swine_sow`.

## F-08 — Medium — Weaned premium is unrecovered at flat catalog price

- **Evidence**: `probes/probe-loop.ts`. Beef-calf lot book value 930,000¢ (900,000 herd value + 30,000 weaned premium) sold at 900,000¢ (150,000¢ × 6) at grade A → 30,000¢ booked to `losses`.
- **Source chain**: `weanedHeadPremiumCents` (`src/farmbench/engine/livestock-growth.ts:356`: `weanWeightKg * head * 20`) → `removeHead` stamps `weanedPremiumCents` on the lot (`animal-care.ts:1532`) → `sellLivestockProduct` books proceeds vs book value (`livestock-value.ts:351`).
- **Fix**: either price the weaned lot into the catalog quote (e.g., a per-head premium stage in `settlementStageMultiplier` for `beef-calf`/`piglet`) or do not capitalise the premium into lot book value when the catalog price is flat per head.

## F-09 — Blocker — 365-day season not run

- **Evidence**: `probes/probe-season-capped.ts` (11 Night ticks, ~7.2 s). 1,460 ticks would exceed the audit budget.
- **Impact**: year-long profit, mortality and market drift for young stock are unverified. The settlement and short-horizon NAV legs are verified.
- **Fix/next step**: run the reference-year harness (`bun run reference:year`) out of band and record the resulting waterfall.

## Verified-passing items (no fix needed)

- `speciesForLivestockProduct('piglet') === 'swine'`, `('beef-calf') === 'beef_cow_calf'` — no fallback or misroute (F-prompt suspicion disproved).
- `gradeMultiplier` is live on the settlement path via `settledLotPriceCents`; A/B/C produce 1 / 0.9 / 0.72.
- Caller-supplied prices are rejected with `INVALID_SALE` before settlement.
- `sellLivestockProduct` removes the correct species cohort and ignores caller `head` for weaned product sales.
- Cash lands in `finance.cashCents`, the ledger balances, and `recordSaleReputation('processor', …)` moves buyer standing.
