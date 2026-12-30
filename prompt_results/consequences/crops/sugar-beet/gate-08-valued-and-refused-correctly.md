# Gate 8 — Valued and refused correctly

## Scope

Trace sugar 11–21 %, tare 4–20 % and value factor 0.75–1.2 through `sugarBeetQuality` → `GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket`; verify coop gating cannot be bypassed and whether a factor above 1 lifts cash.

## Value chain

1. **Harvest quality** — `sugarBeetQuality` (`crop-quality.ts:345`) derives `sugarContentPct` (11–21 %, base 16.5), `tarePct` (4–20 %, base 6), grade (`US No. 1` / `US No. 2` / `sample`) and `valueFactor` (0.75–1.2) from stand quality, soil N, soil water and `daysDelayed`. `harvestQualityOverlay` returns `quantityFactor = 1 − tare/100`, `valueFactor`, `grade`, and a `storageQuality` record.
2. **Lot value** — `harvestToInventory` (`harvest.ts:822`) mints `valueCentsPerUnit = round(base_price (4,800 c/t) × settledValueFactor) − dockage`; `valueCents = quantity × valueCentsPerUnit`. `settledValueFactor` includes `quality.valueFactor × contractFactor × frostFactor × diseaseFactor × …`. **It is not stored on the lot** (only in `valueCents`).
3. **Grade table** — `GRADE_DISCOUNTS` (`grade-discounts.ts`) has `US No. 1: 0`, `US No. 2: 0.02`, `sample: 0.15`, `A: 0`, `B: 0.10`, `C: 0.28`. The sugar-beet ladder therefore prices `sample` at 0.85× and US No. 2 at 0.98×.
4. **Outlet price** — for sugar beet the reachable cash outlets are `sell_spot` (root weight allowed, no drying fee/scale shrink) and forward-contract auto-delivery. `sell_spot` calls `settledLotPriceCents` with `basePriceCentsPerUnit = spot quote`, `grade = effectiveGradeForLot(lot)`, `storageQuality`, `hasStateSignedBuyer`, and `settledValueFactor` **only if the lot carries that property** — which it never does (F-05).
5. **Payable** — with no state-derived factor, `payable = applyStorageCap(applyCounterpartyTerms(min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)))`. Consequences:
   - factor **> 1** can never lift the payable above `gradeAdjustedMarketPriceCents` (US No. 1 = base quote): the high-sugar premium is lost (F-05);
   - factor **< 1** (low sugar/high tare) lowers the lot value below market, so cash falls;
   - `sample` adds the 15 % grade haircut; US No. 2 adds 2 %;
   - `rootStorageSettlementDock` caps price at `market × (1 − max(storageLossPct, conditionDock + rotShare))` (frozen 0.10, wet 0.07, warm 0.04); this double-charges the mass shrink (F-06).
6. **Settlement ticket** — `buildSettlementTicket` (`elevator.ts:884`) is only reached through the elevator path, which is bushel-only: `haul_load` and `deliver_to_coop` both refuse non-`bu` lots, and the only `sugar_beet` non-coop market channel is `spot_elevator` (used through `sell_spot`'s `settledLotPriceCents`, not a ticket). Sugar-beet settlement is therefore the `sell_spot` ledger posting; the elevator ticket is **not reachable** for a root lot.

## Coop gating and bypass check

- `sign_marketing_contract` with `buyer:'coop_contract'` is accepted (`markets.json` lists `sugar_beet` in the coop channel, `price_premium_pct 2`, `daily_capacity_units 4000`). `hasOpenContractForCrop` then sets the harvest `contractFactor = 1` instead of `CONTRACT_FALLBACK_FACTOR = 0.8`.
- The signed contract auto-settles root lots via `settleDueForwardContracts` (`marketing-contracts.ts:1303-1455`), which matches `lot.productId === contract.cropId && lot.unit === contract.unit && lot.quantity > 0`. The contract unit is `crop.base_price.unit` = `t`, so the forward delivery **is** reachable (correcting the prior audit).
- `deliver_to_coop` (`community.ts:536`) still refuses every non-`bu` lot with `VALIDATION_ERROR {lotId, unit}`; the `CLAMP_HOLD_EXCEEDED` alert sends root lots there (F-02).
- `contractSaleMode('sugar_beet', false)` returns `spot_fallback` (never a hard no-sale gate). So an unsigned lot still sells at spot (harvested at 0.8× base in lot value) and a signed lot earns 1.0× at harvest but is only physically delivered through the forward-contract path.

## Anti-laundering

- Caller price/grade keys are rejected on `sell_spot` (`attemptedSpotPriceArgs` → `CALLER_PRICING_IGNORED`); `settledLotPriceCents` re-derives grade from persisted lot truth.
- `sell_direct` refuses sugar beet (no direct/contract channel lists it); `sell_product` returns a unit-aware redirect to `sell_spot`; `donate` consumes the lot with no cash and no relabel.
- Lot splitting preserves per-unit price and sugar/tare/clamp quality.
- **Bypass found:** `process_harvest_lot` (`postharvest.ts:508-704`) accepts a root lot, mints a graded lot at profile grade `A` (0 % discount), adds 10–22 % value, and for non-flower lots **does not carry `storageQuality`**, dropping the clamp/sugar/tare dock. A frozen `sample` lot can therefore be laundered back to a full-quote sale (F-01).
- **Refusal missing:** `cropQualityRefusal` has no sugar-beet branch (`crop-quality.ts:2493-2570`, only dry_bean/barley/potato), so a frozen/low-sugar/high-tare lot is never refused at any outlet (F-08). `refusedSaleDisposal` is never reached for sugar beet.

## Verdict

Partially correct. Discounts, clamp accounting, contract fallback and forward-contract coop settlement work and the coop cannot be bypassed by a different buyer label. But the >1 value factor cannot lift cash (F-05), the clamp dock double-charges (F-06), no sugar-beet refusal exists (F-08), and the post-harvest line can erase the quality verdict (F-01). Evidence: `source-verified`; no probe.
