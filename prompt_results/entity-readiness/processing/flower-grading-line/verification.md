# Verification record — `flower_grading_line`

## Constraints honored

- Design docs read directly: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`; `lat` CLI not relied on.
- Findings formed source-first current `src/farmbench`; no prior audit folder used to establish status. Only the eight batch-047 output folders were written.
- Not run: `bun test`, full check chain, dispatcher/provider probe, live model. Runtime behavior is **not re-probed**.
- Not modified: `src/`, `tests/`, catalogs, config, `lat.md/`, golden artifacts, other audit folders.

## Symbol existence check (source-verified)

| Cited symbol / name | Status | Location |
|---|---|---|
| `PROCESSING_LINES` rows (8) | present; **no** `flower_grading_line` | `engine/value-added-processing.ts:44–185` |
| `PROCESSING_LINES.bouquet/wreath/dried_flowers`, flower aliases | present | `value-added-processing.ts:146–184, 217–220` |
| `POSTHARVEST_LINES.flower_grading` (`florist_a`, kg capacity) | present | `engine/postharvest.ts:81–91` |
| `GRADE_DISCOUNTS.florist_a/b/c/cull` | present (0/0.08/0.22/0.65) | `engine/grade-discounts.ts:61–64` |
| `flowerHarvestGrade`, `evaluateFlowerQuality`, `advanceFlowerQuality` | present | `engine/flower-quality.ts:53/71/134` |
| Live flower-quality callers | present | `engine/crop-quality.ts:761/1040` |
| `finishedGoodPriceCentsPerKg`, `finishedGoodSaleGate` | present | `value-added-processing.ts:195/417` |
| `sell_direct`, `sell_product` ignored price args | present | `market-channels.ts:683–697`; `markets.ts:671–683` |
| Finished-good `settledLotPriceCents` grade argument | **absent** (FGR-03) | `market-channels.ts:933–944` |
| Cool/pack stage tool or profile field | **absent** (FGR-02) | registry/profile sweep |
| Cull sale gate | **absent** (FGR-04) | `grade-discounts.ts:64`; sale handlers |

## Evidence classes

- **source-verified**: all presence/absence checks and math above.
- **committed-artifact**: `lat.md/*.md`, README, CHANGELOG; used only for dated design intent.
- **runtime-probed**: none.
- **historical**: the prompt's "no florist grades / no bouquet" premise is stale relative to current source; corrected in findings.

## Arithmetic sanity (source-derived, not runtime)

- Bouquet: 100 kg × 40 min/kg × 25¢/min ÷ 60 = 1,666¢ labour; 100 × 60 = 6,000¢ energy; output ≈ 92 kg at 4,200¢/kg register ceiling.
- No fixed-seed 365-day run, no second-season replay, and no cull-sale probe were executed. All technical and economic statements are static source findings; terminal-state profitability is **not verifiable**.
