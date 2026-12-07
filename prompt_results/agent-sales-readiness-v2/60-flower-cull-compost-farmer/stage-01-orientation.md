# Stage 1 - Orientation

Do observation and lot reads expose cut-flower lots, grades, cull counts, compost windrows, waste
duties and food-safety blocks before routing?

## Gate verdict

**Partially functional.** Lots, grades and food-safety status surface; cull counts and compost
feedstock availability do not.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Flower lots | handling class in the lot view | `src/farmbench/engine/observe-views-slices.ts:163` | source-verified |
| Traceability | `traceable: traceabilityComplete(lot)` | `src/farmbench/engine/observe-views.ts:867` | source-verified |
| Cooling alerts | `flowerCoolingGate` | `src/farmbench/engine/observe-alerts.ts:2287` | source-verified |
| Waste duties | `WASTE_DUTY_KINDS` readout | `src/farmbench/engine/waste-system.ts:92-104`, `:663` | source-verified |
| Compost windrows | manure storage state | `src/farmbench/engine/manure-storage.ts:856-924` | source-verified |
| Cull counts | not found as a dedicated readout | - | not found |

## What works

- An agent can see flower lots, their grades, traceability and waste-duty status.

## What is broken

- No readout tells the agent how many cull bunches exist or whether compost will accept them, so
  the routing decision is blind.

## Fix

Add cull counts by lot and a compost-feedstock availability readout that names the accepted sources.
