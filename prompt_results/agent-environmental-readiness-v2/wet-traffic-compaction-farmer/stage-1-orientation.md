# Stage 1 - Orientation

Does `get_field_status` expose current compaction, soil moisture and trafficability before an
operation is committed?

## Public surface

| Tool / read | Location | Phase |
| --- | --- | --- |
| `get_field_status` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (order 500) | `*` |
| `get_soil_report` | `observability.ts` (`soilGrading` block) | `*` |
| `manage_work_windows action=read` | `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries` | `*` |

## What the design docs promise

`lat.md/crops.md#Soil`: one soil model tracks water, temperature, nutrients, pH and
compaction per field. `lat.md/weather.md#Work windows`: trafficability has two gates (frozen
ground below 2 C and a ~95% field-capacity wet threshold), and the work-window read combines
smoke, lightning and trafficability. `lat.md/spatial-internals.md`: cell infiltration and
compaction modifiers.

## Source trace

- `get_field_status` rows publish `trafficable`, `soilWaterMm`, `soilTempC`, the soil nutrient/pH
  block, `waterFilledPoreSpace`, and (when set) `compaction`, `deepCompaction`,
  `rootingDepthCm`, `tillageSystem`, plus the harvest `explain` block with a `soil-grading`
  limiter that prices compaction into the realised factor (`observability.ts`,
  `observe-views.ts#harvestExplainView`).
- `get_soil_report` publishes compaction alongside the WFPS and slope readouts.
- `manage_work_windows` reports smoke, lightning and trafficability verdicts with reason codes
  (`OK`, `LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`).

## What works

- Compaction, deep compaction, rooting depth, moisture, WFPS, soil temperature and
  trafficability are all exposed and state-derived before an operation.
- The harvest explain block shows compaction's realised effect as a limiter.
- Trafficability reasons are visible through the work-window tool.

## What is broken or missing for an AI agent

1. **No compaction projection at decision time (Medium).** The status shows the current value
   but not the expected uplift for a planned pass, nor the yield factor. `compactionUplift` is
   computed only at settlement; the agent cannot compare "wait for a dry window" against
   "force the pass now" with numbers.
2. **Two thresholds, one shown (Low).** Trafficability uses PAW >= 0.85 or WFPS >= 0.75
   (`soil.ts#TRAFFICABILITY_MAX_WFPS`), while the compaction model's wet flag uses WFPS > 0.85.
   Neither band is explained in the status.
3. **`compactionFactor(bulkDensity)` is dead (Low).** The exported helper in `soil.ts` has no
   caller, so the published bulk-density relationship never reaches the compaction scalar.

## How to fix

- Add a `compactionProjection` block to the work-order preview or field status: for the bound
  implement, show `wetBase`, `uplift`, the resulting compaction and `compactionYieldFactor`.
- Publish both thresholds and their bases in the work-window read.
- Either wire `compactionFactor` into soil initialization/reporting or remove it.
