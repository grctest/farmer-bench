# Stage 2 — Placement

Do `manage_bees place`, `assessHiveSiting`, `geographyForageFactor` and `bloomBonusForField` set a weather-exposed nectar baseline?

## What works

- **Siting is assessed from real inputs.** `assessHiveSiting(siteKind, {...})` (`src/farmbench/engine/apiary-quality.ts`) returns a hazard factor used in the daily loop (`bees.ts` line ~1105), and the observation publishes `sitingHazardFactor`.
- **Geography and bloom scale the flow.** `geographyForageFactor` prices the landscape, `bloomBonusForField` returns a nectar multiplier and a `blooming` flag used both in the daily loop (`bees.ts` line ~1170) and in observation (`observe-views.ts` line ~513), and `driftExposureForPlacement` prices drift exposure for placement (`apiary-quality.ts#driftExposureForPlacement`, new in this revision).
- **Placement feeds the colony update.** `placementFactor` and `sitingHazard` multiply the nectar flow and the forage weather in `updateColony` (`src/farmbench/engine/bees.ts`).
- **`manage_bees place` is a registered action** (`src/farmbench/tools/livestock/apiary.ts`).

## What is broken or missing for an AI agent

- **The weather-exposed baseline is only partly visible.** The agent sees the siting hazard and drift exposure but not the per-hive placement factor that actually multiplies nectar, so it cannot predict the gain from a better site before moving.
- **No forecast-aware placement advice.** `assessHiveSiting` does not consider the upcoming weather; placement cannot be timed to an approaching dearth or bloom.

## Key references

- `lat.md/livestock.md#Apiary`, `lat.md/catalog-domains.md`
- `src/farmbench/engine/apiary-quality.ts#assessHiveSiting`, `#geographyForageFactor`, `#bloomBonusForField`, `#driftExposureForPlacement`
- `src/farmbench/engine/bees.ts` (placement factor, siting hazard)
