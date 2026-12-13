# Gate 3 — Progressive and bounded

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `harvest_crop`; Night storage passes; `hold_flowers` |
| Handler | `flowerHarvestGrade`/`evaluateFlowerQuality`/`advanceFlowerQuality` (`src/farmbench/engine/flower-quality.ts`); `advanceStoredCropQuality` |
| Engine mutation | Ordered grade ladder a→b→c→cull; vase life/turgor down, damage up monotonically |
| Clamps | quality 0..1; turgor 0..100 (20..100 at harvest); damage 0..100; vase life ≥ 0; spoilage 1..2; storage loss per downgrade ≤ 0.05 |
| Integer quantities | Bunch count safe integer; 8 stems and 1.2 lb per bunch; grade one of four labels |
| Crop-specific | `stemBase = 65 cm`, `bloomBase = 2`, `vaseDays base 9` for `sunflower_flowers` vs 50/5/7 for `cut_flowers` |
| Persisted before/after | florist_a with 9 vase days → warm nights → b/c/cull with shrinking quantity |
| Exact source symbol | `evaluateFlowerQuality`, `advanceFlowerQuality` |
| Evidence class | source-verified |

No arbitrary reset exists; only a fresh cut creates a new snapshot.
