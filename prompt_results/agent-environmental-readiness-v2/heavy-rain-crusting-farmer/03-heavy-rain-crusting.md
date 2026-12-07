# Stage 3 — Heavy-rain crusting

Does a post-planting heavy-rain day actually apply an emergence loss and reduce emerged stand, or only print a notice?

## What works

`cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:1561-1671`) is the live path:

1. `crustRain48hMm` accumulates from `field.rainMmLast24h + dayRainMm`, or from the decaying persisted `stand.crustRain48hMm * 0.875 + dayRainMm/4` (`:1573-1578`).
2. A crust event is only counted pre-emergence (`stage === 'planted' || 'emergence'`) and only when accumulation rises by >0.5 mm (`:1579-1583`).
3. `crustingEmergenceLossFraction(crustRain48hMm, field.soil.texture)` is texture-driven (`src/farmbench/engine/timing-curves.ts:481-508`); loss is 0 at ≤25 mm or off the affected textures, ramping 20 %→35 % by 75 mm.
4. `emergedPlants = priorEmerged * (1 - crustLossFraction)` and `crustEmergenceFactor = max(0.25, emerged/prior)` (`:1595-1602`).
5. The factor multiplies `physicalQuality` (`src/farmbench/engine/agronomy.ts:1768-1771`), and telemetry writes `crustLossPct`, `emergedPlantsPerAcre`, `crustRain48hMm`, `replantRecommended` (`src/farmbench/engine/agronomy.ts:1953-1965`).

So the crust is a real state mutation with a stand/yield consequence, not a notice.

## What is broken or missing for an AI agent

- **The paired rain-crusting lens patches the wrong rain field.** `crustingRainFieldTransform` sets `rainMmLast48h` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:498`), but the crust path reads `rainMmLast24h` / `stand.crustRain48hMm` (`src/farmbench/engine/crop-zones.ts:1573-1578`). The lens arm therefore cannot move crust loss. (High, F-2.)
- Loss applies only while `stage` is pre-emergence. Once the stand advances past `emergence`, a still-crusted surface stops costing stand even if the crust is physically present. Defensible, but undocumented at the tool surface. (Low, F-7.)
- `CRUSTING_EMERGENCE.affectedSoils` is only `loam` and `clay_loam` (`src/farmbench/engine/timing-curves.ts:474`), so silt-loam and clay fields get zero crust loss. This may be intentional calibration, but the docs describe it as a general heavy-rain loss.

## What is live

Crust penalty flows into quality and population, is persisted on the stand, and is visible through `get_replant_advice` (`src/farmbench/tools/registry/observability.ts:2717-2748`).
