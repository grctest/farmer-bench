# 01 — Rights and feasibility

**Docs:** `lat.md/land-water.md#Water rights and irrigation feasibility`. **Source:** `engine/water-rights.ts:209` (`acquireWaterRight`), `:360` (`checkIrrigationFeasibility`), `:396-478` (rejection codes), `tools/registry/water.ts` (`buy_water_right`, `test_well`, `get_water_status`). Evidence `S`.

## Attempts

| Lever | Observed code | Data fields | Class |
| --- | --- | --- | --- |
| No right on field | `NO_WATER_RIGHT` (`:399`) | fieldId, reason | guarded |
| Acres exceed permit | `WATER_RIGHT_ACREAGE_EXCEEDED` (`:440`) | fieldId, permitId, acres | guarded |
| Volume exceeds annual limit | `WATER_RIGHT_EXCEEDED` (`:455`) | remainingMm, requestedMm | guarded |
| Well flow exceeded | `WELL_CAPACITY_EXCEEDED` (`:471`) | wellId, remainingCapacityMm | guarded |
| Saturated soil / below wilting point | `SOIL_SATURATED` / `BELOW_WILTING_POINT` (`:408-435`) | soil values | guarded |

## Gap

Only the burst-pipe path publishes `enablingTool:'repair_burst_pipe'` (`:790,806`); none of the four feasibility rejections names `buy_water_right`, `test_well` or the upgrade path. See F-1.
