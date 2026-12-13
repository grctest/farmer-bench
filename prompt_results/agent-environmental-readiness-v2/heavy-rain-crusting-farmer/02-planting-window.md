# Stage 2 - Planting into a rain-prone window

The soil-temperature gate, the planting-date curve, trafficability and the
work-order binding path for `plant_field`.

## What works

- `CALIBRATED_PLANTING_WINDOWS` fixes per-crop optimum windows and soil gates
  (corn 10 C, soybean 10 C, spring grain 4 C, potato 7.2 C)
  (`src/farmbench/engine/timing-curves.ts:334-415`), and
  `calibratedPlantingSoilTempGate` is the single gate read
  (`src/farmbench/engine/timing-curves.ts:453-465`). `source-verified`.
- Cold seedbeds warn and reduce predicted germination instead of refusing;
  the zone path mirrors the field vocabulary `cold_seedbed:<C>C`
  (`src/farmbench/engine/crop-zones.ts:368-383`; whole-field warning at
  `src/farmbench/tools/registry-work-order-planting.ts:1390-1405`).
  `source-verified`.
- Planting-date yield loss is settled from `CALIBRATED_PLANTING_WINDOWS`
  through `calibratedPlantingYieldFactor` and folded into the stand's
  `plantingFitness` at completion
  (`src/farmbench/engine/crop-completion.ts:815-831`). `source-verified`.
- A residual-herbicide plant-back wait is enforced against the last completed
  spray (`carryoverPlantBackDays`), and mechanical weeding does not restart it
  (`src/farmbench/tools/registry/field-work.ts:319-339`;
  `src/farmbench/engine/application-constraints.ts`). `source-verified`.
- Untrafficable fields are refused by default with `FIELD_NOT_TRAFFICABLE` and
  the reason string from `soilTrafficabilityReason`
  (`src/farmbench/engine/soil.ts:463-474`;
  `src/farmbench/tools/registry-work-order-planting.ts:832-842`);
  `trafficOverride` is exposed in the provider schema through
  `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:1457`).
  `source-verified`.
- `seed_units` is a required-argument alternative, so the provider schema does
  advertise it (`src/farmbench/tools/registry.ts:450-454`). `source-verified`.

## Gaps

- The soil-temperature gate is advisory for planting; only zero predicted seed
  quality refuses. That is intentional (`lat.md/crops.md#Planting timing and
  weather losses`) but means an agent can book a corn plant at 6 C soil and
  only see a warning.
- Nothing on the order path prices the 48-hour crust risk of the *forecast*
  window. The agent must infer it from `get_climate`/forecast reads; the
  planting tool has no crust-risk refusal or warning. `source-verified`
  (absence in `registry-work-order-planting.ts`).

## Agent consequence

The window mechanics are live and deterministic. The crust decision is left
entirely to the agent's forecast reasoning - which is the intended skill - but
the tool surface gives no crust-specific feedback at booking time.
