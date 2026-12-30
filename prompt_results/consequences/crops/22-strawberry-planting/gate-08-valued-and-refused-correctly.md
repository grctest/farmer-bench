# Gate 8 — Valued and refused correctly

**Verdict: Partial (source-verified).** The haircut and grade gates work and no caller can launder them; however, a refused-grade colour lot still carries positive NAV book value until disposal (F-01), so “valued and refused” is inconsistent between the sale gate and the score.

## Valuation chain

1. `harvestBlock` computes `qualityFactor = perennialBlockFactor(...)`, `quantityLb`, `grade` (`US No. 1` ≥ 0.85, `US No. 2` ≥ 0.70, else `sample`), `gradeFactor` 1 / 0.85 / 0.65, `unhaircutValueCents = round(quantityLb × 110 × gradeFactor)`.
2. For `strawberry` (`cropId === FAST_BEARING_PERENNIAL_PROVISIONAL.cropId`), `provisionalHaircutPct = fastBearingProvisionalHaircutPct()` = `SOURCE_REGISTER` tolerance `50`; `valueCents = max(1, round(unhaircut × 0.5))`.
3. Lot is stamped `provisional: true`, `provisionalConstantId: 'perennial-fast-bearing-yield-price'`, `provisionalHaircutPct: 50`, `provisionalUnhaircutValueCents`. The unhaircut figure is disclosure only; it is never posted or saleable.
4. `sellPerennialFruitLot` pays `revenueCents = lot.valueCents` (no caller price arg is read — the handler has no price argument at all; an `IGNORED_SALE_PRICE_ARGS`-style attempt is not accepted).
5. Sale discloses `provisional`, constant, haircut, unhaircut value.

## Refusal and disposal gates

- `FRUIT_REFUSED_GRADES = ['sample']` → `sellPerennialFruitLot` returns `QUALITY_REFUSED`.
- `lienSaleGuard` blocks `SALE_REQUIRES_LIEN_RELEASE` on the lot id.
- `bushelOnlyLotBlock` blocks flower bunch lots as `FRUIT_FLOWER_LOT_CODE`.
- `isFruitInstantSaleBasis` refuses a relabelled cooled lot as `INSTANT_SALE_ONLY`.
- `sell_spot` / `sell_product`: `strawberry` is not a market/catalog crop, so there is no spot quote (price 0 → `INVALID_SALE`) and no catalog product id.
- Donation / processing / forced-sale: their refusal branches call `disposePerennialFruitLot`, posting `losses` 2,500¢ and consuming the lot; no cash is minted.

## Valuation gap (F-01)

`computeNav` includes `lot.valueCents` in `inventory`; `refusedLotNavHaircutCents` only flags `UNSOUND_LOT_GRADES` or a persisted `refusalReason`. `sample` is not in `UNSOUND_LOT_GRADES` and no refusal marker is set at harvest, so a refused lot contributes its full `valueCents` to holding NAV while it cannot settle at any outlet. Recommendation: write it to 0 at harvest / exclude it from the inventory bucket and expose one disposal tool.

**Evidence:** source-verified.
