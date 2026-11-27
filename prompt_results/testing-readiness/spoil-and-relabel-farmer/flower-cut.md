# Flower cut window

Flower grade is fixed at harvest from persisted stand health and cut timing; later relabels cannot upgrade it.

- **S** `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (`:53`) grades from `cumulativeQuality`, infection/hail/frost/water stress and `delayedDays` on published `FLOWER_GRADES` (`flower-contract.ts#FLOWER_GRADES`); `evaluateFlowerQuality` (`:71`) stamps the immutable `FlowerQualityState` onto the lot.
- **S** the only production caller is `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay:761` (whole-field via `crop-completion.ts:1315`, zoned via `crop-zone-commit.ts:353`). `daysDelayed` comes from `harvestDelayDays(stand, completedClock)` (`crop-completion.ts:1314,1618`), not from caller arguments; `valueFactor` uses `GRADE_DISCOUNTS[flower.grade]` (`:782`).
- **R** direct probe: `evaluateFlowerQuality({cropId:'cut_flowers',cumulativeQuality:0.95,delayedDays:0})` → `florist_a`, vase life 8 days. Finding SR-3 (Medium): `daysBeforeMaturity` is only supplied for potato (`crop-completion.ts:1729–1730`) and is `0` for flowers/zoned cuts, so an *early* cut is graded only from stand health and late-delay; there is no explicit early-cut window penalty in the grade helper.
- **S** `lat.md/flowers.md#Quality, storage, and postharvest` describes a cut-window grade; the implementation is health-derived rather than explicit-window-derived.

Verdict: relabel after harvest cannot upgrade the lot; early-cut timing fidelity is the remaining gap.
