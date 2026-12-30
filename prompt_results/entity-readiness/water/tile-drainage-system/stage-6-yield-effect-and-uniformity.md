# Stage 6 — Yield effect and uniformity

**Stage verdict: Fully functional for the yield channel; advisory helpers are
correctly labelled (source-verified).** Tile drainage reaches yield through the
persisted soil-water/WFPS channel; pivot uniformity/VRI/sensor advice are wired
as claimed.

## Trace

| Item | Evidence |
|---|---|
| `yield.ts#waterStressFactor` is advisory only (documented "no production settlement caller") | `yield.ts:88-101` |
| Live water stress: `soil.ts#waterStress(soil)` feeds `legacyWaterQuality` in `etWaterQualityFactor`, combined with `etDeficitYieldFactor` via `min` | `agronomy.ts:189-200, 1978-1990`, `soil.ts:673` |
| Tile drainage changes `soil.waterMm` via `updateSoilWithFlux`, so it reaches `waterStress`, WFPS, `drainedWaterloggingFactor` and yield quality | `agronomy-field-weather.ts:296-320`, `agronomy.ts:1853-1865` |
| `pivotUniformityFactor`: ≥85% → 1, else `max(0.5, 0.55 + pct/200)`, `clogged` below 70% | `water-rights.ts:987-1006` |
| `walkPivotInspection`: clogged share = `(85 − pct)/100`, recommendation string | `water-rights.ts:1008-1030` |
| `inspect_pivot` tool calls `walkPivotInspection`; `applyIrrigateCompletion` calls it for the `PIVOT_UNIFORMITY` notice | `field-work.ts:483-540`, `water-rights.ts:1875-1880` |
| `setVariableIrrigation` stores bounded 0.5..1.5 zone multipliers; `variableIrrigationFactor` (acreage mean) and `settleVariableIrrigation` (per-zone) applied at settlement | `variable-irrigation.ts:116-210`, `water-rights.ts:1900-1910` |
| `sensorIrrigationAdvice` proposes a pass from noisy, hidden moisture; installed probe narrows error; never publishes exact moisture | `sensor-irrigation.ts:265+`, `crop-animal-expansion.ts:336` |
| Tool names: `sensorIrrigationAdvice` → `schedule_irrigation`; `walkPivotInspection` → `inspect_pivot`; `setVariableIrrigation` → `set_variable_irrigation`; `setDrainageOutlet` → `manage_water_ops` | source-verified |

## Notes

The prompt's live-tool-name notes match the tree. `yield.ts#waterStressFactor`
has no production caller (confirmed), while `soil.ts#waterStress` reaches
`etWaterQualityFactor` (confirmed). Tile-drainage yield effect therefore runs
through persisted soil water rather than any caller assertion.
