# Stage 3 — Heavy-rain crusting

A post-planting heavy-rain day must actually reduce emerged stand, not merely print a notice.

## What works
`crustingEmergenceLossFraction` (`src/farmbench/engine/timing-curves.ts:452-479`) is calibrated: 25 mm over 48 h on loam/clay-loam starts a 20–35% emergence loss rising linearly to 35% at 75 mm; other textures return 0. `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:1428-1477`) applies it only pre-emergence, on a genuinely new rain event, and passes the field's real texture. Runtime probe: loss 21.5%/27.5%/35% at 30/50/80 mm on loam, 0 on sand. `agronomy.ts:1431-1445` persists `crustLossPct`, `crustRain48hMm` and the reduced emerged population; alerts are posted by `observe-alerts.ts:1006-1008`.

## What is broken or missing for an agent
The weather accumulator that the read tool uses advances only at night (`agronomy.ts:1042-1044`). A morning tool read can report 0% loss while the settlement derivation is already at 30.5% for the same rain day (runtime probe in `findings-and-fixes.md#F1`).

## Fix
Publish the engine's `crustRain48hMm` derivation on the observation and have `get_replant_advice` consume it rather than `field.rainMmLast48h`.

## Evidence
[S] source-verified, [R] runtime-probed. `lat.md/crops.md#Planting timing and weather losses` now labels `crustingStandFactor` a deprecated advisory alias, so there is no second live crust curve.

## Renewal (current source)

Stage is fully functional: `crustingEmergenceLossFraction` (`timing-curves.ts:446-479`) and `cropWeatherStress` (`crop-zones.ts:1491-1503`) apply a texture-driven loss and persist `crustRain48hMm`/`crustLossPct` through `agronomy.ts:1154,1573`. The former morning-read lag is resolved — `get_replant_advice` reads the same `stand.crustRain48hMm` derivation (`observability.ts:2585`).
