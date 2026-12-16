# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Low) — Fish is a non-catalog product with a single bespoke outlet

- **Where:** `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` mints
  `productId: 'fish'`; `tools/registry/crop-animal-expansion.ts` (`sell_fish`) →
  `animal-enterprises.ts#sellFish`. No `fish` row exists in
  `src/farmbench/catalog/data/products/`.
- **Observed:** the lot cannot be priced by `settledLotPriceCents`'s catalog base
  or sold through `sell_product`; NAV sees it only as an inventory lot with a
  stamped value. The dedicated outlet works and is documented, but the fish
  enterprise is outside the shared product/gate machinery.
- **Fix:** add a `fish` catalog product (lb unit, provisional 500 c/lb, source
  row) and route `sellFish` through the shared product path, or publish the
  sole-outlet constraint in the pond status/observation.

## F2 (Low) — No committed dressing-yield or fish-grade probe

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** yield/grade multipliers are source-verified but unrecorded.
- **Fix:** add a deterministic fixture comparing two carcass weights and two fish grades, asserting posted cents.

## Non-findings (checked, no defect)

- `WOOL_CENTS_PER_LB` has two live settlement callers, grade-scaled, with a yearly clip gate.
- `fishGrade` is stamped at harvest, refuses grade C, and prices the sole outlet.
- `GRADE_MULTIPLIERS` is consumed through `gradeMultiplier` by wool, apiary, auction and carcass sales.
- Processor acceptance refuses before head/value removal and reprices accepted loads.
- All animal-product payouts are engine-derived; caller prices are ignored.
