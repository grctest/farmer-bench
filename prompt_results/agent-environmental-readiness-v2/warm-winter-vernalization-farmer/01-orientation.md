# 01 — Orientation (chilling readout before and after the winter commitment)

**Question.** Does `get_field_status` expose accumulated chilling hours, the crop
requirement and the satisfied flag before the agent commits to a winter crop?

**Evidence class:** `runtime-probed` (seed 1, public dispatcher) + `source-verified`
+ `doc-verified`.

## What the agent can see

### Before planting — `get_crop_guide`

`get_crop_guide { cropId: 'winter_wheat' }` returns `vernalizationIncluded: true`
and `requiresMultiYear: true` / `yearOffset: 1`, plus a `harvestHorizon` block with
`enablingTool: 'season --days 730'`. It does **not** publish the chilling
requirement (600 h) or the 7 °C soil-temperature band:

```
vernalizationIncluded: true
vernalizationRequirementPublished: false
requiresMultiYear: true
harvestHorizon: { runDays: { startDay: 127, endDay: 507 }, yearOffset: 1,
                  requiresMultiYear: true, enablingTool: 'season --days 730' }
```

The catalog card (`winter_wheat.json`) carries only
`gdd.vernalization_included: true`; the 600-hour constant is
`VERNALIZATION_REQUIRED_CHILLING_HOURS`
([phenology.ts](/workspace/farmer-bench/src/farmbench/engine/phenology.ts:205)),
re-exported as `WINTER_WHEAT_CHILLING_HOURS`
([agronomy.ts](/workspace/farmer-bench/src/farmbench/engine/agronomy.ts:285)), and
the cold band is `CHILLING_SOIL_TEMP_C = 7`
([chill-photoperiod.ts](/workspace/farmer-bench/src/farmbench/engine/chill-photoperiod.ts:8)).
Neither is surfaced by the planting-time guide.

### After planting — the shipped zoned path

Every standard run is zoned (`SPATIAL_DEFAULTS` keeps zones and grid on; opening
fields are built with two zones). A real `plant_field` call at day 250 returns
`OK` and creates the plants on **zone** stands `Z-01` and `Z-02`; `field.cropStand`
stays `undefined`.

`get_field_status` on that field (after the plant order completes) returns:

| Field | Value |
|---|---|
| `crop` | `null` |
| `gddAccrued` | `0` |
| `vernalization` | absent |
| `vernalizationProgress` | absent |
| `vernalizationSatisfied` | absent |
| `stageHold` | absent |
| `zones[]` | `{ zoneId, acres, cropId, stage, yieldPotentialPct }` only |

`get_zone_detail` adds `stage` and `cropId` but no `gddAccrued`,
`vernalizationHours` or fraction, and `progress` is `{}`. One real Night tick
credits 24 h of chilling to both zone stands (soil temperature 6.47 °C) and the
public readouts remain empty. `get_observation` emits an empty top-level
`vernalization: []` list — it is built only from `field.cropStand`.

The readout itself works: moving the Z-01 stand onto the whole-field record and
re-reading `get_field_status` produces

```
vernalization: { hours: 24, requiredHours: 600, shortfallHours: 576,
                 basis: 'persisted chilling hours short of the winter-wheat requirement',
                 enablingTool: 'get_field_status' }
harvestHorizonNotice: { code: 'HARVEST_OUTSIDE_HORIZON', requiredAbsoluteDay: 507,
                        enablingTool: 'season --days 730' }
```

### Why the readout is invisible on zoned runs

- `get_field_status` builds its `zones` rows with only `zoneId`, `acres`,
  `cropId`, `stage`, `yieldPotentialPct`
  ([observability.ts](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:562)).
- The chilling block is gated on `field.cropStand`
  ([observability.ts](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:1068)).
- `get_zone_detail` returns no stand GDD/chill fields
  ([observability.ts](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:1268)).
- `vernalizationReadout` reads `field.cropStand` only
  ([observe-views.ts](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1011))
  and the top-level `vernalization` list is built from `field.cropStand`
  ([observe-views.ts](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1298)).

Docs expect the field observation to surface the stand and the zoned path to
credit Night chilling with the same vernalization scaling
([crops.md](/workspace/farmer-bench/lat.md/crops.md:44), [crops.md](/workspace/farmer-bench/lat.md/crops.md:46)).
The zoned stand does carry the state; the observation layer drops it.

## What works

- The whole-field chilling readout is complete and truthful (`hours`,
  `requiredHours`, `shortfallHours`, `enablingTool`), and `vernalizationProgress` /
  `vernalizationSatisfied` are exposed when a stand is on `field.cropStand`.
- `get_crop_guide` honestly warns that winter wheat is multi-year
  (`requiresMultiYear: true`, `enablingTool: 'season --days 730'`).

## What is broken or missing

- **F-01 (High):** On the shipped zoned ruleset, the agent that planted a winter
  crop cannot see accumulated chilling, the requirement, the satisfied flag, the
  stage hold, or even `gddAccrued` — neither in `get_field_status`, nor
  `get_zone_detail`, nor `get_observation`.
- **F-04 (Medium):** The 600-hour requirement and the 7 °C cold band are not
  discoverable before planting (`get_crop_guide` publishes only the
  `vernalizationIncluded` flag).

## Fix

- Add per-zone stand fields (`gddAccrued`, `vernalizationHours`,
  `vernalizationProgress`, `vernalizationSatisfied`, `stageHold`) to the
  `zones` mapping in `observability.ts#get_field_status` (~line 562) and to
  `get_zone_detail`.
- Derive the top-level `vernalization` list in `observe-views.ts` (~line 1298)
  from `field.zones` as well as `field.cropStand`.
- Publish `vernalization: { requiredChillingHours, soilTempBandC }` in the crop
  guide payload from `VERNALIZATION_REQUIRED_CHILLING_HOURS` and
  `CHILLING_SOIL_TEMP_C`.

## Evidence

- Probe: [`probes/probe-01-orientation.seed1.ts`](probes/probe-01-orientation.seed1.ts)
  → [`probes/probe-01-orientation.seed1.out`](probes/probe-01-orientation.seed1.out).
- Source: `observability.ts` (field status + zone rows),
  `observe-views.ts#vernalizationReadout`, `phenology.ts`,
  `chill-photoperiod.ts`, `crop-zones.ts`.
- Docs: `lat.md/crops.md#Crop development`,
  `lat.md/spatial-realism.md#Field zones`.
