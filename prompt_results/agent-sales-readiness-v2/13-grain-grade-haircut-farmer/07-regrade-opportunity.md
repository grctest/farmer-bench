# Stage 7 — Regrade opportunity

**Question:** can the agent improve grade before sale, and does that improvement
change realized price?

## What the source shows

- `src/farmbench/engine/drying.ts#dryGrainLot` regrades via
  `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` and resets the moisture copy and aging clock; a high-moisture lot dried into the safe band becomes `US No. 1`/`US No. 2`/`US No. 3` by moisture.
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` ages stored lots nightly and can downgrade them.
- `src/farmbench/engine/postharvest.ts#processHarvestLot` can upgrade a raw lot's grade within daily capacity, minting a `*-GRADED` lot.
- `src/farmbench/engine/drying.ts#effectiveGradeForLot` is the read every sale outlet uses, so a changed persisted grade changes the haircut in both helpers.

## Verdict

**Works.** Drying and post-harvest processing are real grade levers with priced costs, and the improvement reaches the sale price. Caveat: storage aging can reverse it, so timing matters.

## Evidence

Source-verified: `engine/drying.ts#dryGrainLot`, `#effectiveGradeForLot`;
`engine/crop-quality.ts#grainGradeAfterDrying`, `#advanceStoredCropQuality`;
`engine/postharvest.ts#processHarvestLot`.
