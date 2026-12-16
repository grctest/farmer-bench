# Stage 3 — Nitrogen to protein

**Question:** trace `barleyProteinPctFromNitrogen`; does the computed protein land
on the harvested lot?

## What the source shows

- `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen` returns
  `9.5 + (effectiveN − 60) × 0.022` clamped to 7-16%, weighting top-dress N at
  1.6 and side-dress at 1.2.
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` reads
  `field.proteinInputs` for barley, computes or reuses the protein, calls
  `maltingBarleyQuality`, and stamps `proteinPct: maltingProteinPct` into the
  harvest report (`harvest.ts#HarvestReport` carries `proteinPct`).
- `src/farmbench/engine/harvest.ts#readGrainLotQuality` reads it back, and
  `settledLotPriceCents` receives it as a lot-carried dock input.
- `src/farmbench/engine/crop-operations.ts` also sums the recorded N program so
  split applications compose (line ~614-650).

## Verdict

**Works.** The N program reaches a persisted lot protein that settlement reads.
One caveat: protein is only computed when `field.proteinInputs` exists; a
malting-candidate lot without a recorded spec falls to `feed` at 0.7 value.

## Evidence

Source-verified: `engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`,
`engine/crop-completion-harvest.ts#applyHarvestCompletion`,
`engine/harvest.ts#readGrainLotQuality`.
