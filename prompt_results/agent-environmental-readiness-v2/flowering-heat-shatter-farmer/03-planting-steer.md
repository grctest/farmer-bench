# Planting steer

## Scope

Do planting work orders shift flowering date so early or late heat exposure changes the yield outcome?

## Status

- Evidence class: `source-verified` + `derived` + `runtime-probed` (work-order booking)
- Outcome: **the date lever is real and can dodge the seed-1 lethal day; the agent just cannot see the risk in advance**

## What works

- `plant_field` (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` → `src/farmbench/tools/registry-work-order-planting.ts`) creates a real work order, binds the planter/tractor, consumes seed inventory and records planting date in the stand. `activate_work_order` exposes the binding step; omitted machine/operator leaves a queued order that must be activated, so the work is not a no-op.
- GDD is accumulated from planting day through `gddForDay` and `stageForGdd`; the legal planting window and optimal window are exposed by `get_crop_guide` (`windowRunDays`: corn planting days 46–97, optimal 56–81; soybean 71–117; corn_early 41–86).
- Because `flowering` is at the 0.5–0.7 GDD band, moving the planting date does move the anthesis date. On seed 1 / `F-001` (neutral catalog climate) the derived field-weather GDD run gives:

| Crop | Planting day | Flowering window (outcome) |
|---|---:|---|
| corn | 46 | days 127–143 (kill day 143) |
| corn | 56 | days 129–143 (kill day 143) |
| corn | 66 | days 132–143 (kill day 143) |
| corn | 76 | days 138–143 (kill day 143) |
| corn | 86 | days 144–164 (survives) |
| corn | 97 | days 151–172 (survives) |
| corn_early | 41 | days 119–137 (survives) |
| corn_early | 46 | days 121–138 (survives) |
| corn_early | 56 | days 123–141 (survives) |
| corn_early | 66 | days 126–143 (kill day 143) |
| soybean | 71 | days 127–144 (no kill; 4-day minimum not reached) |
| soybean | 117 | days 161–179 (no kill) |

- Thus the planting-date lever drives a real production outcome on seed 1: standard corn planted early (46–76) flowers across the 38.4 °C day 143 and dies, while late planting (86–97) flowers after it and survives; `corn_early` is the mirror image (early safe, late dies); soybean avoids the kill because its minimum is four consecutive hot days. This is a genuine steer, not a cosmetic difference.

## What is broken or missing

### 1. The steer is blind because the forecast omits the live heat-spike and climate truth (FH-02, [High])

The only route to an ex-ante decision is `get_weather_forecast` + `predictedFloweringDay`. On seed 1 the forecast for the lethal day 143 is 26.0 °C (p50) with a p90 of 31.7 °C, below the 38.4 °C field truth and the 38 °C kill threshold. The agent can only infer a risk from a generic crop guide; it cannot see the heat event that decides the crop.

### 2. The crop guide has no flowering/heat-risk view (FH-09 + FH-15, [Medium])

`get_crop_guide` publishes windows and `toMaturityGDays`, but no per-planting-date projections: no predicted flowering date for each legal planting day, no current GDD rate, no heat-risk band, and no warning that the current season's weather puts the anthesis window across the hottest days. The agent must mentally combine a static predicted date with an inaccurate forecast.

### 3. The default zoned planting path is not reflected back (FH-01, [Critical])

Planting a zoned field writes the stand to each zone (`createZonedPlantingWorkOrder`), but `get_field_status` and `get_observation` do not expose the zone GDD/flowering date/hot-day telemetry (verified with a zoned-state probe). The steer is observable only indirectly through `zones[].stage`.

### 4. Work-order activation friction is not stated on the plant result

When `plant_field` is called without `machine_id` and `operator`, the result is `QUEUED` with `machineId: null` and `operatorId: null`. `activate_work_order` then requires `machineId`; an agent that treats the queued result as booked never plants. The lifecycle driver always passes a machine id and operator. The tool contract is documented in `lat.md/tool-domains.md` but the response does not carry a clear `enablingTool` for the missing binding in every case. A runtime call with only an implementation id produced `IMPLEMENT_INCOMPATIBLE` and a call with the utility tractor produced `NO_CAPABLE_EQUIPMENT`; the successful path requires a matched power-unit/implement selection or a known-good machine. This is a usability gap for a planting-steer agent.

## Fixes

1. **Make the date-to-flower preview a first-class read** — add a `plantingSteer` block to `get_crop_guide` (or a new read) that takes `gddTarget`, the current date, and a weather GDD sample from `weatherForRunDay`, and returns predicted anthesis p10/p50/p90 per candidate planting date plus the lethal/non-lethal heat risk. This uses the already-existing `projectedAnthesisDayPercentiles` in `src/farmbench/engine/phenology.ts`.
2. **Expose the same forecast truth the sim uses** — fix `get_weather_forecast` to pass the field/climate context (FH-02) and cite a single seeded reality.
3. **Surface zone stand telemetry** — include zone-level `gddAccrued` and `predictedFloweringDay` in `get_field_status`/`get_zone_detail` (FH-01).
4. **Improve the planting response** — when `plant_field` returns `QUEUED`/`PROPOSED`, always include an `enablingTool: 'activate_work_order'` and the candidate machine/implement binding (or auto-bind in the factory). The `activating` helper already has the list of candidate pairs (see `registry-work-order-zones.ts`); return it to the agent.

