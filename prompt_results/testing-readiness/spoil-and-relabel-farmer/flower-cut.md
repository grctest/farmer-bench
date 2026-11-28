# Flower cut window

Checks that grade is fixed at harvest from persisted stand health and cannot be upgraded by a later relabel.

## Documented intent
- `lat.md/flowers.md#Quality, storage, and postharvest`: cut-window grade and persisted bunch quality.

## Current source
- `flowerHarvestGrade` (`engine/flower-quality.ts:53`) grades from persisted stand health minus `delayedDays * 4` and stress terms; `FLOWER_GRADES` is the published ladder. `[source-verified]`.
- Harvest grade is stamped into state via `evaluateFlowerQuality`/`advanceFlowerQuality`; a relabel cannot change it because sale reads the persisted state. `[source-verified]`.
- `crop-completion.ts:1729–1730` supplies `daysBeforeMaturity` only for potato (`0` for flowers); `crop-zone-commit.ts:362` also passes `0`. `[source-verified]`.

## Finding
- **SR-3 (still open, Medium):** an early cut outside the flower window is graded from health, not earliness — no explicit early-cut grade penalty. `[source-verified]`.

## Verdict
Persisted grade / no relabel: **pass**. Early-cut penalty: **gap**.
