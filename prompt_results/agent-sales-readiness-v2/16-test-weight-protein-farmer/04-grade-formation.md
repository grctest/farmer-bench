# Stage 4 — Grade formation

**Question:** check `harvestGrade`; does it consume test weight and protein
instead of ignoring them?

## What the source shows

`src/farmbench/engine/harvest.ts#harvestGrade(moisturePct, testWeightLbPerBu,
maxMoisturePct=15.5, minTestWeight=54, topGradeFloor=58)`:

- `high moisture` above the moisture ceiling,
- `light test weight` below 54 lb,
- `US No. 1` at or above 58 lb,
- otherwise `US No. 2`.

It consumes test weight fully and **takes no protein argument**. Protein is handled separately: `maltingBarleyQuality` produces a `malting`/`feed` grade and a `valueFactor` folded into the lot, and `worstGrade([...])` combines it with `harvestGrade` at harvest completion.

## Verdict

**Gap (F3, Low) for the literal claim.** Protein never passes through
`harvestGrade`; the two-channel design still lets protein price the lot, but the
prompt's expectation that the grade helper consumes both bands is false.

## Fix

Either extend `harvestGrade` with an optional protein band (keeping the current
defaults byte-identical for callers that omit it), or rename/document the malting
channel as the protein authority beside test-weight grading.

## Evidence

Source-verified: `engine/harvest.ts#harvestGrade`,
`engine/crop-quality.ts#maltingBarleyQuality`,
`engine/crop-completion-harvest.ts#applyHarvestCompletion`.
