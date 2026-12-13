# Stage 07 - Growth and monitoring

**Verdict: Partially functional.** The whole-field stand lifecycle is live, but the zoned stands used by the default opening advance with no daily quality channels at all (PUM-01), and `get_field_status` has no generic next-tool hint (PUM-11).

## Claim under test

Stages planted -> emergence -> vine -> flowering -> fruit set -> mature. `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay` and `photoperiodFactor` must advance the stand; `dailyQualityProduct` must be stage-gated; `get_field_status` must publish population, stage, predicted flowering, pollination status, water/nitrogen stress and the next enabling tool. A missing bloom/pollination observation is a real finding for this crop.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Stage ladder | Live | `phenology.ts#stageForGdd`/`#stageForStandGdd` over `STAGE_GDD_FRACTIONS`; pumpkin is a grain-ladder crop (no flower cycle) | source-verified |
| Stand creation and advance | Live | `#createCropStand`, `#advanceCropStandTick`, `#advanceStandDayWithClimate` | source-verified |
| Effective GDD | Live | `#effectiveGddForDay`; pumpkin is day-neutral so photoperiod is neutral | source-verified |
| Daily quality (whole field) | Live | Agronomy supplies water/nutrient/thermal/pest/physical/management channels and `pollinationFactor` | source-verified |
| Daily quality (zoned) | **Bypassed** | `agronomy.ts:2078-2120` calls `advanceAllZones(...)` without a `quality` argument; `crop-zones.ts#advanceZoneTick` defaults every channel to 1 (only frost/heat kill gates and GDD apply). The default opening is zoned | source-verified |
| `get_field_status` population/stage | Live | `crop.stage`, `gddAccrued`, `emergedPlantsPerAcre`, `targetPlantsPerAcre` | source-verified |
| Predicted flowering | Live (advisory) | `predictedFloweringDay` + `floweringProjection` | source-verified |
| Pollination status | Live at flowering | `pollination` block and `pollinationDeficit` with `enablingTool: manage_bees` | source-verified |
| Water/nitrogen stress | Partial | ET demand/actual/deficit and `cropQuality`; for pumpkin the Ky diagnostic is absent (PUM-03) | source-verified |
| Next enabling tool | Partial | Block-specific hints only (PUM-11) | source-verified |

## Findings

**PUM-01 (High) - zoned stand growth bypasses every daily quality channel.** `advanceAllZones` is called with kill-gate inputs but no `quality`, so `advanceZoneTick` runs with `waterQuality`, `nutrientQuality`, `pestQuality`, `managementQuality` and `pollinationFactor` all defaulting to 1. On the default zoned opening a stand therefore accrues biomass at full quality except for frost/heat kill gates: drought, nutrient deficiency, pest pressure, rotation penalties and - for the strongest-pollination crop in the catalog - pollination deficit never reach zoned yield. This is an economically exploitable overstatement of yield and a material mismatch with the documented loop.

**PUM-11 (Low) - no generic next-enabling-tool.** `getFieldStatus` publishes enabling tools only in selected sub-blocks, so an agent must infer the next action from stage and alerts.

## Trace

- Whole field: agronomy -> `advanceFieldCrop` -> `advanceStandDayWithClimate` (with quality).
- Zones: agronomy -> `advanceAllZones` -> `advanceZoneTick` (no quality).
- Persisted: `field.cropStand` and `field.zones[].cropStand`; sensitivities sum to 1 (invariant hub).
- Observation: `get_field_status`, `get_crop_guide`.
- NAV: `crop-valuation.ts#growingCropValueCents`; zone NAV through `zoneCropValues`.
