# Stage 1 - Orientation

Do observation and lot reads expose cut-flower lots, grades, cull counts, compost windrows, waste
duties and food-safety blocks before routing?

## Gate verdict

**Partially functional.** Lots, grades, food-safety status and cull counts surface; compost
feedstock availability does not.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Flower lots | handling class in the lot view | `src/farmbench/engine/observe-views-slices.ts:163` | source-verified |
| Traceability | `traceable: traceabilityComplete(lot)` | `src/farmbench/engine/observe-views.ts:867` | source-verified |
| Cooling alerts | `flowerCoolingGate` | `src/farmbench/engine/observe-alerts.ts:2287` | source-verified |
| Waste duties | `WASTE_DUTY_KINDS` readout | `src/farmbench/engine/waste-system.ts:92-104`, `:663` | source-verified |
| Compost windrows | manure storage state | `src/farmbench/engine/manure-storage.ts:856-924` | source-verified |
| Cull counts | `cullBunches`/`cullSharePct` in `flowerEnterprise` observation and `get_flower_enterprise` | `src/farmbench/engine/flower-enterprise.ts:652-699`; `src/farmbench/engine/observe.ts:3231-3238`; `src/farmbench/tools/registry/diversification.ts:575-595` | source-verified |
| Compost feedstock availability | not found as a readout | - | not found |

## What works

- An agent can see flower lots, their grades, traceability, waste-duty status and cull counts.

## What is broken

- No readout tells the agent whether compost will accept flower cull or which feedstock sources are accepted, so
  the compost routing decision is blind.

## Fix

Add compost-feedstock availability to the existing `flowerEnterprise` readout, naming the accepted sources.
