# Stage 2 — Product existence

**Question:** verify each documented product is in the catalog and reachable by a
public sale tool; a documented-but-missing product is a finding.

## What the source shows

- Catalogued animal products include `wool`, `lamb`, `pork`, `meat-chicken`,
  `graded-carcass` and `beef-calf` under `src/farmbench/catalog/data/products/`.
  These are saleable through `sell_product` (`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`)
  or the wool path in `tools/registry/animal-care.ts`.
- **Fish is different:** `src/farmbench/engine/animal-enterprises.ts#harvestFishPond`
  mints an inventory lot with `productId: 'fish'`, `unit: 'lb'`, a grade and
  `sourcePondId`, but there is no `fish` row in the product catalog. The sole
  lawful outlet is `tools/registry/crop-animal-expansion.ts` `sell_fish` →
  `animal-enterprises.ts#sellFish`, which prices from `fishProvisionalPrice()`
  (the `fish-cents-per-lb` provisional register row) and
  `FISH_GRADE_MULTIPLIER`, not from `settledLotPriceCents`'s catalog base.

## Verdict

**Gap (F1, Low).** Every documented product is reachable, but fish is a non-catalog product reachable only through its dedicated tool; generic sale/observation surfaces cannot price it (`sell_product` would return a redirect or `NOT_FOUND`). The `sell_fish` tool description states this explicitly.

## Fix

Either add a `fish` row to the product catalog (with lb unit and the provisional price) so the shared gates and NAV read it uniformly, or document in the fish status/observation that `sell_fish` is the only outlet.

## Evidence

Source-verified: `engine/animal-enterprises.ts#harvestFishPond`, `#sellFish`;
`tools/registry/crop-animal-expansion.ts` (`sell_fish`);
`catalog/data/products/*.json`.
