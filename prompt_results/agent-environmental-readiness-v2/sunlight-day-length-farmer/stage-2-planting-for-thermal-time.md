# Stage 2 — Planting for thermal time

**Exposed, reachable and functional for settlement; not functional as a light/thermal steering lever.** Planting work orders bind resources and settle real stands from the actual completion day, but the agent cannot file a target sowing day and the only photoperiod/vernalization-sensitive crop cannot reach maturity inside the scored year.

## Design intent

`lat.md/season-workflows.md` and `lat.md/tool-domains.md#Work-order tools` describe binding work orders; `lat.md/crops.md#Crop development` says stands open from the true sowing date and GDD targets come from the catalog. The persona wants to plant so sensitive stages land in favourable light.

## What works

- `plant_field` / work-order creation is registered (`tools/registry-work-order-planting.ts`) and binds a machine/operator or queues instead of silently charging seed; `maybeActivateCropWorkOrder` annotates `workOrderId`, `workOrderStatus` and `enablingTool` (`lat.md/tool-domains.md#Work-order tools`).
- Settlement creates a real `CropStand` through `createCropStand` (`crop-completion.ts:636-674`) with `plantingDay: completedClock.day`, `plantingYear`, catalog `base_c`, `upper_c`, `to_maturity_c_days` and `vernalization_included` (`crop-completion.ts:638-645`).
- `populationFactor` is now caller-overridable within `0.2..1.5` (`registry-work-order-planting.ts:1004-1023`), so an agent can express a population/size intent.
- Stand creation derives `predictedFloweringDay` from sowing day and GDD target (`phenology.ts#createCropStand:224-230`, `#predictedFloweringDayFor:12-33`) and publishes it (`observe-views.ts:1295-1297`).

## What is broken / missing for an AI agent

- There is no `plantingDay` argument on `plant_field` or `createPlantingWorkOrder`; `plantingDay` is consumed only by `get_replant_advice` (`registry/observability.ts:1267-1307`). Settlement hardcodes `completedClock.day`, so anthesis can be steered only by filing earlier and hoping the scheduler binds on that day; scheduler binding can move completion away from filing day.
- `predictedFloweringDayFor` uses a flat `CALIBRATED_DAILY_GDD = 12` (`phenology.ts:10,28-32`), not crop- or weather-specific thermal time, so the projected flowering date is a rough calendar estimate rather than a plan target the agent can trust for light windows.
- Winter wheat — the only crop with `vernalization_included: true` (`catalog/data/crops/winter_wheat.json:9`) — has `to_maturity_c_days: 1650` and an Aug 25–Oct 5 planting window, mapped into the March–February crop-year calendar (`core/calendar.ts:31,105-116`). Its ~1200 seasonal thermal GDD ceiling (base 0 °C, upper 25 °C) leaves it short of the ~1568 GDD maturity threshold (`stageForGdd` 0.95 band, `phenology.ts:276-291`) before day 365, even before vernalization/photoperiod gating. The one light-sensitive crop is therefore structurally unmonetisable in a single scored season.

## How to fix

Add a bounded optional `plantingDay`/`plantingDayTarget` argument to `plant_field` and `createPlantingWorkOrder`, carry it in `effectData`, use it for `createCropStand(... plantingDay ...)`, register the key in both fallback JSON and `COMMON_TOOL_ARG_KEYS`, and echo the predicted flowering day in the work-order result. Make the projection use the crop catalog GDD target and a seeded seasonal thermal-time forecast rather than a constant 12. Rebalance the light-sensitive crop (lower target / spring-planted vernalization crop / cross-year carry-over inside the horizon) and add a seeded test that a light-aware planting reaches `mature` and is saleable by day 365.

Citations: [[lat.md/crops#Crop development]], [[lat.md/tool-domains#Work-order tools]], [[lat.md/simulation#Phase clock]], [[lat.md/core-primitives#Calendar]].
