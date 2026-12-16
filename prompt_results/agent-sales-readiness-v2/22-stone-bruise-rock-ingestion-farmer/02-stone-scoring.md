# Stage 2 — Stone scoring

**Question:** trace `stoneBruiseDockagePct`; is a stony field's dockage computed
and stored on the lot?

## What the source shows

- `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct(stoneLoad)` returns
  `round(load * 0.04 * 10_000) / 10_000` for load clamped to 0..3 (0 / 4% / 8% / 12%).
- Caller: `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
  computes `stoneDockage = stoneBruiseDockagePct(stoneLoad) *
  stoneDockageSensitivityForCrop(crop.id)` only for `isStoneSensitiveCrop`, and
  applies it to `harvestedQuantity` as `(1 - stoneDockage)` at lot mint.
- The lot therefore carries fewer bushels; the dockage percentage itself is not a
  separate lot field, but its effect is baked into quantity.

## Verdict

**Works.** The dockage is computed at harvest and realized as reduced quantity.

## Evidence

Source-verified: `engine/soil-grading.ts#stoneBruiseDockagePct`,
`engine/crop-completion-harvest.ts#applyHarvestCompletion` (lines ~911-916, ~1427).
