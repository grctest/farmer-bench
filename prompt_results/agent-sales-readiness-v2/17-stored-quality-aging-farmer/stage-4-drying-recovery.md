# Stage 4 — Drying recovery

Question: does `grainGradeAfterDrying` restore grade, and therefore price?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Regrade | `crop-quality.ts#grainGradeAfterDrying` (line 2756) | Only acts when `grade === 'high moisture'`; ≤ safe moisture → US No.1, ≤15% → US No.2, ≤18% → US No.3. | source-verified |
| Producer of the label | `harvest.ts#harvestGrade` (line 275, 293) | Returns `high moisture` when moisture exceeds the crop max, so the precondition is reachable. | source-verified |
| Sale tool caller | `storage.ts:960-966` and `storage.ts:1165-1171` | `manage_storage action:dry_batch/dry` writes the regraded lot and re-prices at the pre-dry unit price. | source-verified |
| Engine caller | `drying.ts:491` and `drying.ts:1778` | Drying engine also regrades via the same authority. | source-verified |
| Price coupling | `drying.ts#effectiveGradeForLot` (970) → `markets.ts#spotQuoteForLot` (763, 785) | Sale grade gate reads persisted lot grade. | source-verified |

## Trace

A wet lot harvested above the crop's moisture ceiling carries `high moisture`. The
`manage_storage` dryer action lowers moisture and calls `grainGradeAfterDrying` with the dried
moisture; when the result is inside the safe band the grade becomes `US No. 1`. Because
`spotQuoteForLot` grades the lot through `effectiveGradeForLot`, the improved grade is what the
elevator quote prices. This stage is genuinely end-to-end.

The one caveat is that drying does not touch `storageQuality.storageLossPct`, so a lot that was
already aged before drying keeps its accumulated loss share even after the grade improves.

## Verdict: Functional

See F17-5 (low): drying regrades but does not reset the recorded storage-loss share.
