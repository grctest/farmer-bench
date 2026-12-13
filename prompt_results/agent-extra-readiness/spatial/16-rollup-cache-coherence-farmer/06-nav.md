# Stage 6 — NAV

Question: does field quality reach scoring so the quality change is visible in NAV, not only in `data`?

## What the source shows

- `gridQualityFactorFor` (`src/farmbench/engine/spatial/grid-tick.ts:232-245`) converts `state.gridQuality` into a `[0,1]` factor.
- Its live callers are `src/farmbench/engine/crop-completion-harvest.ts:427`, `src/farmbench/engine/crop-completion.ts:1412` and `src/farmbench/engine/observe-views.ts:2406` (explain block). The first two are whole-field harvest settlement.
- Every realism field is zoned (`lat.md/spatial-realism.md#Field zones`), and zoned harvest settles through `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` → `settleZonedHarvest` → `harvestZone`, which never call `gridQualityFactorFor` (grep of the file finds no reference).

## Impact

On the path the agent actually plays, a change in closed `q_day` moves `data` (zone/field means) but not the lot, grade, yield or NAV. The quality factor reaches NAV only for whole-field stands, which zoned fields do not use.

## Verdict

**FAIL.** The stage's requirement "quality change visible in NAV" is not met for zoned realism runs; it is visible only in telemetry.
