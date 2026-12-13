# Stage 8 — Evidence and settlement

Question: does the closed `q_day` reach zone means, field quality and NAV in a fixed-seed year, or is the whole close cosmetic?

## Source-traced reach

1. **Zone means:** yes. `closeNightChunks` → `qDayRollup` → `qDayByZone` (`src/farmbench/engine/spatial/grid-tick.ts:1060-1078`), stored in `state.gridQuality` (`grid-tick.ts:1226-1232`) and published by `get_grid_status`.
2. **Field quality:** yes, the acres-weighted rollup `fieldQDay`.
3. **NAV / settlement: only on whole-field settlement paths.** `gridQualityFactorFor` is called from `crop-completion-harvest.ts:427` and `crop-completion.ts:1412`, which settle whole-field stands. Every realism field carries zones (`lat.md/spatial-realism.md#Field zones`; opening field via `attachRealismZonesToField`), and zoned harvest books/settles through `applyZoneDECommit` → `settleZonedHarvest` → `harvestZone` (`src/farmbench/engine/crop-zone-commit.ts:984-1160`), which never reads `state.gridQuality` or `gridQualityFactorFor`. So for the shipped scenario the closed `q_day` does not change a lot's grade, yield or value.

## Consequence

The close is **not cosmetic as telemetry** (zone/field means are published and checksummed) but is **cosmetic for settlement** on the path the agent actually plays. A fixed-seed year would show `qDayByZone` moving while NAV is unchanged by it. No runtime probe was run under the batch rules; this is a source-reachability conclusion.

## Verdict

**FAIL for settlement reach, PASS for telemetry reach.** The lens "settlement reads the live q_day" is not satisfied on zoned fields.
