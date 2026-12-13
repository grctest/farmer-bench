# Stage 07 - Growth and monitoring

**Verdict: Partially functional.** The whole-field stand lifecycle and Sclerotinia readout are live, but zoned stands - the default opening - advance without any daily quality channel (DRY-03), and the field read has no generic next-tool hint (DRY-08).

## Claim under test

Stages planted -> emergence -> vegetative -> flowering -> pod fill -> mature. The stand helpers must advance it; `dailyQualityProduct` must be stage-gated; `get_field_status` must publish population, stage, predicted flowering, water/nitrogen stress, disease pressure and the next enabling tool.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Stage ladder | Live | `stageForGdd`/`stageForStandGdd`; `get_crop_guide` publishes stages and the `pod fill -> grain_fill` alias | source-verified |
| Stand advance | Live | `createCropStand`, `advanceCropStandTick`, `advanceStandDayWithClimate` | source-verified |
| Effective GDD | Live | `effectiveGddForDay`; dry bean is day-neutral so photoperiod is neutral | source-verified |
| Daily quality (whole field) | Live | Agronomy supplies all six channels (no pollination flag, though the engine has a 0.6 dry-bean hive sensitivity - DRY-07) | source-verified |
| Daily quality (zoned) | **Bypassed** | `agronomy.ts:2078-2120` calls `advanceAllZones(...)` with no `quality`; `advanceZoneTick` defaults every channel to 1 (DRY-03) | source-verified |
| `get_field_status` population/stage | Live | `crop.stage`, `gddAccrued`, `emergedPlantsPerAcre`, `targetPlantsPerAcre` | source-verified |
| Predicted flowering | Live (advisory) | `predictedFloweringDay` + `floweringProjection` | source-verified |
| Disease pressure | Live | `infectionPressure`, `leafWetnessHours`, `sclerotiniaPressure` (dry bean is the one crop whose pressure is published) | source-verified |
| Water/nitrogen stress | Partial | ET demand/actual/deficit and `cropQuality`; soil N; Ky stage published through telemetry for dry bean | source-verified |
| Next enabling tool | Partial | Block-specific hints only (DRY-08) | source-verified |

## Findings

**DRY-03 (Medium) - zoned stand growth bypasses every daily quality channel.** `advanceAllZones` is called without `quality`, so water, nutrient, pest, management and pollination channels default to 1; only frost/heat kill gates and GDD apply. The default opening is zoned, so dry bean's drought, nutrient, pest, rotation and Sclerotinia-surrogate stresses never reduce zoned yield.

**DRY-08 (Low) - no generic next-enabling-tool.** `getFieldStatus` publishes enabling tools only inside selected blocks.

## Trace

- Whole field: agronomy -> `advanceFieldCrop` -> `advanceStandDayWithClimate` (with quality).
- Zones: agronomy -> `advanceAllZones` -> `advanceZoneTick` (no quality).
- Persisted: `field.cropStand`, `field.zones[].cropStand`; sensitivities sum to 1 (invariant hub).
- Observation: `get_field_status`, `get_crop_guide`.
- NAV: `crop-valuation.ts#growingCropValueCents`, zone NAV through `zoneCropValues`.
