# Gate 8 — Valued and refused correctly

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `sell_perennial_fruit`, `dispose_perennial_fruit` |
| Handler | `sellPerennialFruitLot`, `disposePerennialFruitLot` |
| Grade truth | US No. 1 (≥0.85), US No. 2 (≥0.7), `sample`; value = lb × 110¢ × grade factor × (1 − haircut) for the provisional profile; no caller mark |
| Refusal | `sample` → `QUALITY_REFUSED` everywhere; paid disposal only |
| Lien guard | `SALE_REQUIRES_LIEN_RELEASE` |
| Unit guard | Flower bunch → `FLOWER_BUNCH_ONLY` |
| Instant-sale assertion | Relabelled basis → `INSTANT_SALE_ONLY` |
| Provisional truth | Sale prices from the haircut `lot.valueCents`; `provisionalUnhaircutValueCents` is reported, never paid |
| Exact source symbol | `sellPerennialFruitLot`, `FRUIT_REFUSED_GRADES`, `lienSaleGuard` |
| Evidence class | source-verified |
