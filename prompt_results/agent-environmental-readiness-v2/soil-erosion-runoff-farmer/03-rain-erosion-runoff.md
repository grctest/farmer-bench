# Stage 3 — Rain-driven erosion and nutrient runoff

Does rainfall actually remove soil and P/K with real state mutation?

## What works

- `erosionLossKgHaPerYear` prices slope, annual rain, cover and residue (`src/farmbench/engine/soil.ts:1232-1246`); `phosphorusPotassiumRunoffKgHa` prices transport from runoff depth, slope and cover against P/K pools above agronomic thresholds (`:1420-1456`).
- `runoffForField` is the single authority for the P/K read, used by settlement (`src/farmbench/engine/agronomy-field-weather.ts:352-375`), the observation (`src/farmbench/tools/registry/observability.ts:2496-2499`) and automation (`src/farmbench/engine/automation.ts:297-304`).
- Settlement debits the P/K pools through `applyNutrientFlux` (`src/farmbench/engine/agronomy-field-weather.ts:368-375`), and topsoil/N/OM is debited at night via `applyErosionSoilDebit` (`src/farmbench/engine/soil.ts:1472-1532`, called from `src/farmbench/engine/agronomy.ts:1471-1484`).
- Waterway sediment is conveyance-aware through `waterwaySedimentLossForField` (`src/farmbench/engine/tile-drainage.ts:643-658`).

## What is broken or missing for an AI agent

- **The read and the settlement use different transport depths.** `get_erosion_status` passes `precipMm: wx?.precipMm` and omits `runoffMm` (`src/farmbench/tools/registry/observability.ts:2496-2499`), so `phosphorusPotassiumRunoffKgHa` falls back to precipitation as the transport depth (`src/farmbench/engine/soil.ts:1434-1441`). Settlement passes the actual `runoffDepthMm` (`src/farmbench/engine/agronomy-field-weather.ts:353-360`). The agent's read can therefore overstate runoff relative to what is actually debited. (Medium, F-4.)
- **Waterway sediment is gated on tile installation.** Settlement only adds `waterwaySedimentKgHa` when `drainage?.tileInstalled === true` (`src/farmbench/engine/agronomy.ts:1460-1467`), but `get_drainage_risk` computes it whenever a drainage record exists (`src/farmbench/tools/registry/observability.ts:2434-2441`). A field with a degraded grassed waterway but no tile loses no waterway sediment in settlement. (Medium, F-3.)

## What is live

Rain and cover genuinely drive soil and nutrient loss, and the loss is debited from real pools, not just displayed.
