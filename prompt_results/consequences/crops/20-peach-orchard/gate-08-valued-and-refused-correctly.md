# Gate 8 — Valued and refused correctly

**Verdict: Partially functional.** Grade, book value, instant-sale basis, lien and
salvage basis all come from persisted truth, and relabeling is refused. The same truth
is *not* consumed by NAV (refused lots are still fully counted), by food-safety holds,
or by disposal outlets with respect to liens.

## One truth chain (source-verified)

`perennialBlockFactor` → `harvestBlock` grade/quantity/value →
`FRUIT-<fieldId>-<year>` lot → `sellPerennialFruitLot` → cash → NAV. Block salvage
reads the same structure record (`resaleValueCents`) that NAV prices.

- Grade from factor: `>= 0.85 → US No. 1 (×1)`, `>= 0.7 → US No. 2 (×0.85)`, else
  `sample (×0.65)` (`harvestBlock:1017-1024`). `FRUIT_REFUSED_GRADES = ['sample']`
  (`:295`).
- Book value: `round(quantity × priceCentsPerLb × gradeFactor)` (`:1025-1027`). Peach
  price is 50¢/lb from the profile; no catalog quote is invented.
- Instant-sale basis stamped by harvest: `FRUIT_INSTANT_SALE_BASIS` with
  `holdingWindow: 'none'`, `holdingTimeDiscountCents: 0` (`:308-312,1071`). A lot whose
  `fruitSaleBasis.saleBasis` is relabelled is refused with `INSTANT_SALE_ONLY_CODE`
  via `isFruitInstantSaleBasis` (`:323-328,1171-1175`).
- Flower-bunch lots are refused by the shared `bushelOnlyLotBlock` gate with
  `FRUIT_FLOWER_LOT_CODE` (`:1161-1163,1275-1277`).
- Lien: `lienSaleGuard` on lot id at sale and on structure id at removal
  (`:1182-1185,1353-1368`), enabling `pay_off_lien`/`release_lien` from
  `lender.ts:856-871`.
- Refused grade exit: `disposePerennialFruitLot` posts 2,500¢ to `losses` and removes
  the lot (`:1257-1318`); reachable from donation, forced-sale and processing fallbacks
  (`registry/community.ts:226-249`, `registry/market-channels.ts:209-233`,
  `registry/value-added-processing.ts:54-56`).

## Same-truth violations

1. **P2 (High)** — `computeNav.collectRawSums` sums raw `lot.valueCents` for every
   inventory lot (`scoring.ts:766-773`), including a `sample` lot that
   `sell_perennial_fruit` refuses. A refused 368,400 lb peach lot at book 11,973,000¢
   still inflates holding NAV by that amount (forced-liquidation basis by the 0.85
   inventory haircut). The lot's grade is not consulted by valuation.
2. **P16 (Medium)** — `sellPerennialFruitLot` never calls
   `lotGradeHoldQuarantineBlock` / `lotConsumptionBlock` (`food-safety.ts:590,892`), so a
   lot held or quarantined by the shared safety authority still settles here at book
   value.
3. **P6 (Medium)** — disposal fallbacks omit the lien check, so a pledged refused lot
   can be destroyed without `SALE_REQUIRES_LIEN_RELEASE`; the pledge/funds marker is
   left dangling.
4. **P3 (High)** — `frostHarvestGateForField` (`water-operations.ts:810-842`) accepts a
   block's crop id and provisional hardiness (`peach: −2 °C` in
   `weather.ts#FROST_CROP_HARDINESS_C`, provisional flag in
   `water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS`) but has **zero callers**; a
   frost-day block harvest mints a full-value lot with no risk stamp or refusal.

## Stated gaps (not invented mechanics)

- **No cold chain for fruit lots.** Lots carry `fruitSaleBasis` only; there is no
  `flowerQuality`/cooler seam and `FRUIT_INSTANT_SALE_BASIS` declares no holding
  discount. Holding a lot warm/long cannot change settlement — disclosed by design,
  and reported as a missing consequence per prompt §6.
- **No buyer-side acceptance/discount gate.** There is no buyer identity or standing
  path for fruit; the only "refusal" is the grade/basis/lien gate above. A sound-but-low
  US No. 2 lot settles at its 0.85 grade factor at the single outlet; there is no
  distressed buyer that discounts further. Report as a gap, not a fabricated mechanic.
- **Duplicate lot/sale** is prevented by unique lot id and full-quantity consumption
  (`harvestBlock:1000-1003`, `storage-logistics.ts:890-893`).

**Technical support:** partially functional. **Economic:** grades and book values are
correct at settlement, but NAV overstates refused inventory and a frost/hold exposure
never reaches the lot truth.
