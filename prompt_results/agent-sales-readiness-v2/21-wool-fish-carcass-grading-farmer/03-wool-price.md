# Stage 3 · Wool price

**Lens question:** trace `WOOL_CENTS_PER_LB`; is the rate actually applied to a
settled payment?

## What works

- The wool clip is a real, graded inventory lot. `shearWool`
  (animal-enterprises.ts:268) grades the fleece with `woolGradeForHerd`
  (line 282) and calls `applyWoolClip` (livestock-husbandry.ts:2007) with
  `priceCentsPerLb: WOOL_CENTS_PER_LB * gradeMultiplier(grade)` (line 286).
  The same clip authority is used by the `husbandry_task shear` path in
  `src/farmbench/tools/registry/animal-care.ts` (line 656).
- `applyWoolClip` mints exactly one `WOOL-<year>-<herd>` lot, consumes the
  collectable wool units, and is guarded by `woolLastShearYearIndex` plus a
  lot-id check, so a replay cannot mint a second clip.
- The lot is saleable through `sell_product` (and `sell_direct`). Grade reaches
  cash at `settledLotPriceCents` (market-sale-paths.ts:476), which takes the
  lowest of the lot's per-unit value and the catalog quote adjusted by the
  canonical grade haircut.
- Seed-1 dispatcher probe: buy 8 sheep, advance 6 days, shear (56 lb, grade C),
  file the movement certificate the sale gate demands, sell:

```
sell wool OK {"quantitySold":56,"priceCentsPerUnit":81,"welfareScore":76,
              "welfareMultiplier":1.025,"revenueCents":4649,
              "frictionCents":11,"netRevenueCents":4638}
wool cash delta 4638
```

So wool value does land in cash, and grade C pays 81 c/lb (113 × 0.72) rather
than 113.

## What is broken or missing

### F-12 (medium) · `WOOL_KG_PER_HEAD` is dead; the live yield is a different constant

`WOOL_KG_PER_HEAD = 3.5` (animal-enterprises.ts:33) is documented in
`lat.md/livestock-systems.md` as the published wool yield, but it has **no
caller**:

```
grep -rn WOOL_KG_PER_HEAD src/farmbench  -> only the definition
```

The live yield is `WOOL_LB_PER_SHEEP_SHEARING = 8`
(livestock-husbandry.ts:1775), read by `shearingYield` (line 1816) and therefore
by `applyWoolClip`. The documented 3.5 kg (7.72 lb) is not the 8 lb the engine
actually pays.

**Fix:** use `WOOL_KG_PER_HEAD` inside `shearingYield` (converted with `KG_PER_LB`)
or delete it and correct the docs; keep one authority.

### F-13 (medium) · `WOOL_CENTS_PER_LB` is a cap, not the price authority

The constant has two live callers (both shear paths), but it only sets the lot's
book value. `sellLivestockProduct` prices wool from the product catalog's
`base_price.amount_cents` (113), and `settledLotPriceCents` pays
`min(book per lb, grade-adjusted catalog quote)` (market-sale-paths.ts:694-702).
Raising `WOOL_CENTS_PER_LB` alone cannot raise a payment; only lowering it below
the catalog quote changes cash. The wool price is therefore duplicated between
`WOOL_CENTS_PER_LB` and `products/livestock.json`, with the catalog winning.

**Fix:** make one authority. Either feed the catalog price into the clip
(`applyWoolClip` reads the product quote) or register `WOOL_CENTS_PER_LB` as the
catalog value with a provenance row and assert equality at load.

### F-16 (low) · The fleece moisture-taint branch is unreachable

`fleeceConditionGrade` (livestock-husbandry.ts:1947) has exactly one caller,
`woolGradeForHerd` (animal-enterprises.ts:48), and it always passes
`moistureTaint = false`. The documented behaviour that a "moisture-tainted or
stale fleece caps the grade at B/C" (animal-enterprises.ts:39-41) can therefore
never fire for taint; only the stale-fleece band is live.

**Fix:** derive taint from persisted fleece/storage state and pass it, or delete
the branch and the doc claim.

### Note · The wool sale is gated by the whole sheep herd

The seed-1 probe needed a movement certificate (`CERTIFICATE_REQUIRED`) because
the flock had a purchase movement, and the standstill blocked the sale for six
days after purchase. `sellLivestockProduct` runs `livestockSaleGate` for every
sheep herd (registry-livestock-sales.ts:418-424) even though a wool sale removes
no head. This is defensible traceability but should be documented as a
prerequisite chain on the wool path.

## Evidence

- `src/farmbench/engine/animal-enterprises.ts#WOOL_KG_PER_HEAD`,
  `#WOOL_CENTS_PER_LB`, `#KG_PER_LB`, `#shearWool`
- `src/farmbench/engine/livestock-husbandry.ts#WOOL_LB_PER_SHEEP_SHEARING`,
  `#shearingYield`, `#applyWoolClip`, `#fleeceConditionGrade`
- `src/farmbench/tools/registry/animal-care.ts` (shear clip, line 654)
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
  `#gradeMultiplier`
- `src/farmbench/catalog/data/products/livestock.json` (wool, 113 c/lb)
- Probe: seed 1, `/tmp/opencode/probe-wool.ts` (organic buy → advance → shear →
  movement certificate → sell through `invokeTool`).
