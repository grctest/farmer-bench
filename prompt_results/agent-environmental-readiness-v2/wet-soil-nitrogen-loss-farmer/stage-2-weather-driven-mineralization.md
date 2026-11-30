# Stage 2 — Weather-driven mineralization

Warm, wet days must release N into the plant-available pool.

## What works
`dailyNitrogenMineralizationKgHa` (`src/farmbench/engine/soil.ts:794-842`) applies a Q10 temperature factor capped at 2.5 and a water factor from wilting point through field capacity into saturation. `updateSoilWithFlux` debits the active-organic pool and credits ammonium and total N (`:563-570,594-601`). A runtime probe on a clay soil at 20 °C produced ≈10.01 kg/ha mineralization. `lat.md/crops.md#Soil` documents the pool model.

## What is broken or missing for an agent
A separate OM mineralization credit in `crop-nutrients.ts:245-250` adds plant-available N without debiting the pool, so a portion of mineralization is unaccounted in the mass balance.

## Fix
Route that credit through the soil flux (`findings-and-fixes.md#F4`).

## Evidence
[S] source-verified, [R] runtime-probed.

## Renewal (current source)

Stage is fully functional: `dailyNitrogenMineralizationKgHa` (`soil.ts`) applies the Q10/water factors and `updateSoilWithFlux` debits the organic pool. The former unaccounted OM credit in `crop-nutrients.ts` is no longer present, so mineralization reconciles through the soil flux.
