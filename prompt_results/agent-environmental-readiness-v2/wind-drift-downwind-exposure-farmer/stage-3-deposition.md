# Stage 3 — Deposition

## What the agent needs

A continuous deposition factor must decide how much product reaches the target versus moving off-target.

## What works

- `driftDepositionFactor` (`weather.ts:1354-1384`) uses bearing alignment (`cos²`), distance decay, a setback exclusion and a wind push `0.4 + 0.6·min(1, windMs/12)`, clamped to [0,1]. [runtime-probed] 1000 m target: 0.45 with wind from 90°, 0 with wind from 270° — continuous in wind/distance/bearing. [source-verified]
- Applied in settlement (`crop-interventions.ts:294-321`) with a probability `factor × 1.5 × cover × (1 + risk)`. [source-verified]
- Docs: `lat.md/weather.md#Weather and climate#Field weather`, `lat.md/compliance-trade.md#Compliance and trade integrity#Application label checks`. [source-verified]

## What is broken or missing

- **W-04 (Medium-High):** the deposition source uses `fieldLocationFromId(field.id)` (`crop-interventions.ts:272`), while hail uses `microclimate.locationM` (`agronomy.ts:1190-1192`) and the agent can set it via `set_field_microclimate`. Moving a field changes hail exposure but not drift deposition. [source-verified]

## How to fix

Use `fieldWeatherProfileForField(field).locationM` as the deposition source so drift and hail share the centroid.

## Renewal (current source)

Stage is functionally live but split: `driftDepositionFactor` (`weather.ts:1354-1384`) is continuous and applied at settlement (`crop-interventions.ts:294-321`), yet the deposition source at `:271` is `fieldLocationFromId` rather than the hail centroid (F3).
