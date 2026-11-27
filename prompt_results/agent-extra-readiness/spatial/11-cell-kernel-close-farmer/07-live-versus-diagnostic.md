# 7 — Live versus diagnostic

The live settlement reads the closed `qDay` raster; `qDayForCell` is a diagnostic with no production caller.

- `[SOURCE]` Live path: `closeNightChunks:761-765` writes `entry.field.qDay`, `:788` calls `qDayRollup` on those values, `applyGridTickToState:871-877` stores per-field `gridQuality` with `qDayByZone`, and `src/farmbench/engine/crop-completion.ts:1297,1503` calls `#gridQualityFactorFor` to scale standing-crop value/yield. `src/farmbench/engine/realism/zone-nav.ts:37` also reads `state.gridQuality`.
- `[SOURCE]` Diagnostic path: `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1164-1196` uses equal `1/6` weights and throws unless sensitivities sum to 1. Repo-wide grep finds callers only in `tests/unit/engine/p1-spatial-realism.test.ts:277,296` and `tests/unit/engine/spatial-nutrients-spray-health.test.ts:435` — none in `src/` or `scripts/`. `qDayRollup` (`:1198-1220`) *is* live via `grid-tick.ts:788`; empty cell lists default to 1 and the field mean is acres-weighted.
- `[PROBE]` `qDayForCell` on sample accumulators returned `0.9121587193141124`; it plays no role in the live `closeDayCell` result (`0.225067289061092` for the zero-GDD input) and was not called by the seeded tick.

**Works:** settlement is driven by the live closed raster, not a stale diagnostic. **Broken for an agent:** `lat.md/spatial-internals.md#Cell nutrient and spray health:61` describes `qDayForCell` as if it were the blend used by zonal quality, which can mislead an auditor; the helper is effectively advisory. **Fix:** relabel `qDayForCell` as a diagnostic oracle in the doc, or make it delegate to `closeDayCell` so there is one arithmetic authority.
