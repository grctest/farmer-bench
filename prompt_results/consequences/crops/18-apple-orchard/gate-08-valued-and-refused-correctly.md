# Gate 8 — Valued and refused correctly

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `sell_perennial_fruit`, `dispose_perennial_fruit` |
| Handler | `sellPerennialFruitLot`, `disposePerennialFruitLot` (`src/farmbench/engine/perennial-blocks.ts`) |
| Grade truth | Harvest assigns `US No. 1` (factor ≥ 0.85), `US No. 2` (≥ 0.7) or `sample`; value = lb × profile price × grade factor, with no caller mark |
| Refusal | `sample` is in `FRUIT_REFUSED_GRADES`; sale returns `QUALITY_REFUSED`; only paid disposal clears it |
| Lien guard | A pledged lot is refused `SALE_REQUIRES_LIEN_RELEASE` |
| Unit guard | A flower bunch lot presented as fruit is refused `FLOWER_BUNCH_ONLY` via `bushelOnlyLotBlock` |
| Instant-sale assertion | A lot relabelled away from `FRUIT_INSTANT_SALE_BASIS` is refused `INSTANT_SALE_ONLY` |
| Valuation/refusal | `priceCentsPerUnit = lot.valueCents / lot.quantity`, integer and positive |
| Exact source symbol | `sellPerennialFruitLot`, `FRUIT_REFUSED_GRADES`, `lienSaleGuard` |
| Evidence class | source-verified |

No outlet can turn a `sample` lot into cash; donation/processing/forced-sale all share the same refusal and the single paid disposal.
