# Gate 8 — Valued and refused correctly

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `sell_perennial_fruit`, `dispose_perennial_fruit` |
| Handler | `sellPerennialFruitLot`, `disposePerennialFruitLot` |
| Grade truth | Harvest assigns US No. 1 (≥0.85), US No. 2 (≥0.7) or `sample`; lot value = lb × 80¢ × grade factor; no caller price |
| Refusal | `sample` → `QUALITY_REFUSED` at every outlet; only paid disposal |
| Lien guard | Pledged lot → `SALE_REQUIRES_LIEN_RELEASE` |
| Unit guard | Flower bunch lot → `FLOWER_BUNCH_ONLY` |
| Instant-sale assertion | Relabelled basis → `INSTANT_SALE_ONLY` |
| Exact source symbol | `sellPerennialFruitLot`, `FRUIT_REFUSED_GRADES`, `lienSaleGuard` |
| Evidence class | source-verified |
