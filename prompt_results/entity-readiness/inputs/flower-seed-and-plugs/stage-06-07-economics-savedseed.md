# Stages 6–7: Seed expense/enterprise budget and saved seed/relicensing

## Stage 6: Seed expense and the enterprise budget

### Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Seed cost per acre | `seedCostCentsPerAcre` finds `seed-${cropId}` and multiplies catalog rates | `catalog/economics.ts:89-120, 238-244` | source-verified |
| Gross revenue | `grossRevenueCentsPerAcre` requires yield-unit == price-unit | `catalog/economics.ts:61-80` | source-verified |
| Flower-yield-price match | yield `bunch/ac`, price `bunch` → matches | `crops/cut_flowers.json:41-48`; `sunflower_flowers.json:40-47` | source-verified |
| Indicators | `cropEconomicIndicators` → gross, seed, N, margin, break-even | `catalog/economics.ts:167-200` | source-verified |
| Provenance gaps | every estimate/low field reported | `catalog/economics.ts:203-216` | source-verified |
| Expense posting | order: prepaid/cash; delivery: inventory/prepaid; consumption: inventory debit at plant | `input-market.ts:920-932,1076-1092,1486-1545` | source-verified |
| Variety seed cost (engine) | `VARIETIES` has no flower rows, so `variety.seedCostCentsPerAcre` unavailable | `engine/varieties.ts:30-186` | source-verified |

`seedCostCentsPerAcre` is source-derived (not caller-supplied) and uses the bunch basis correctly: `grossRevenueCentsPerAcre` returns `12000 bunch × 650c` for cut flowers and `5400 × 900c` for ornamental sunflowers because the yield unit and price unit both equal `bunch`. Oilseed bushel logic is not applied.

The seed expense is posted through the same double-entry path (order prepaid, delivery inventory, planting consumption), so it is not double-counted. But the per-acre figure is `seed-cut_flowers` 8c × 45,000 = 360,000c/ac ($3,600/ac) versus gross $78,000/ac; every input is `estimate/low` provenance, so the margin is a provisional catalog claim, not evidence of viability. Plug pricing (45c/cell) is not part of the enterprise budget at all.

**Stage 6 verdict: Partially functional.** Expense is computed and posted once on a correct bunch basis; economic realism is unverified and plug cost is outside the budget.

## Stage 7: Saved seed and relicensing

### Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Saved-seed price share | `SAVED_SEED_PRICE_SHARE = 0.3` applied to any `category: seed` order with `savedSeed` | `input-market.ts:303, 824-831` | source-verified |
| Saved lot quality | untested bin-run defaults (germ 75, vigor 0.8, ambient) | `input-market.ts:543-558` | source-verified |
| Trait licence default | saved seed gets `traitLicensed: false` | `input-market.ts:573` | source-verified |
| Relicense tool | charges a stewardship fine, stamps receipt, sets `traitLicensed: true` | `tools/registry/inputs.ts:540-599`; `input-market.ts:528-530` | source-verified |
| Hybrid/no-save restriction | none found for flower crops | — | source-verified (absence) |

The saved-seed discount and relicensing path are live for all seed-category SKUs, including the flower hybrids, with no crop-specific no-save rule. A farmer can save flower seed at 30% of list and relicense it, bypassing 70% of seed expense. Whether that is agronomically valid for F1 cut-flower hybrids is not modelled; the licence breach is only the generic `traitLicensed` flag. Plugs are not caught by `isSeedProductId`, so their saved-seed economics differ.

**Stage 7 verdict: Partially functional.** The path is live and identity-safe (relicense never mutates in place), but there is no hybrid-specific guard and no flower rule.
