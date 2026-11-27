# Stage 3 — Planting steer

**Settlement functional, steering not exposed.** Planting work orders bind and settle into real stands, but there is no sowing-date target argument, so the agent cannot aim anthesis at a favourable heat window.

## Design intent

`lat.md/season-workflows.md` and `lat.md/tool-domains.md#Work-order tools` describe binding work orders; the persona uses planting date to steer flowering away from hot windows.

## What works

- Planting work orders bind a machine/operator or queue with `workOrderId`/`workOrderStatus`/`enablingTool` annotations (`lat.md/tool-domains.md#Work-order tools`); completion creates a real stand through `crop-completion.ts#applyCropWorkOrderCompletion:636-674`.
- Stand creation carries `plantingDay: completedClock.day`, catalog GDD target/base/upper temperature and a `predictedFloweringDay` (`crop-completion.ts:638-645`; `phenology.ts:224-230`), so an earlier filing can shift the stage calendar.
- A failed stand can be replanted via `replant: true` (`registry-work-order-planting.ts:995-997`; `crop-completion.ts` failed-stand gate), giving a recovery path after heat kill.

## What is broken / missing for an AI agent

- No `plantingDay`/`planting_day` argument on `plant_field` or `createPlantingWorkOrder`: the key appears in `input-schema-fallbacks.ts:71,587`, but it is consumed only by `get_replant_advice` (`registry/observability.ts:1267-1307`). Settlement hardcodes `completedClock.day` (`crop-completion.ts:641`), and scheduler binding can move completion away from filing day.
- Without a trustworthy `predictedFloweringDay` (stage 2) or a >7-day heat forecast (stage 1), there is no optimisation target to aim at even if a sowing-day argument existed.
- `populationFactor` is caller-overridable (`registry-work-order-planting.ts:1004-1023`) but has no heat-calendar semantics.

## How to fix

Add a bounded optional `plantingDay` argument to `plant_field`/`createPlantingWorkOrder`, carry it in `effectData`, use it for `createCropStand`, register it in both fallback JSON and `COMMON_TOOL_ARG_KEYS`, and echo the (weather-aware) predicted flowering day in the work-order result. Keep the scheduler free to rebind but surface any slip in the result so the agent can re-plan.

Citations: [[lat.md/tool-domains#Work-order tools]], [[lat.md/scheduler#Work orders]], [[lat.md/crops#Planting timing and weather losses]].
