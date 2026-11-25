# Stage 3 — Heavy-rain crusting

**Design intent.** `lat.md/crops.md#Planting timing and weather losses` and `lat.md/weather.md#Daily weather` define a >25 mm / 48 h crusting event on loam/clay-loam that cuts emergence 20-35% (`CRUSTING_EMERGENCE`, `timing-curves.ts:352-389`). The prompt requires a real emergence loss, not a notice.

**Exposed / reachable / functional**

- The calibrated helper is **live**: `crustingEmergenceLossFraction` is imported and called in `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:1288`), which `createAgronomySystem` calls on every field tick (`src/farmbench/engine/agronomy.ts:848-865`). Threshold `rainMmWithin48h > 25` on textures `loam|clay_loam` (`timing-curves.ts:369-388`); the canonical opening is loam (`src/farmbench/engine/scenario.ts:45`), so the texture gate is reachable.
- `dailyWeather` (`src/farmbench/engine/weather.ts:319`) produces real rain from the wet/dry Markov chain and Gamma amount bands (`weather.ts:336-353`, `calibrated-weather.ts#WET_DRY_MARKOV` :138, `#PRECIPITATION_GAMMA` :185), capped at 150 mm/day (`weather.ts:180`). The accumulator `prev*0.875 + precip/4` can cross 25 mm in a wet spell or on a strong convective day.
- The loss is **functional**: `emergedPlants = priorEmerged*(1-crustLossFraction)` and `crustEmergenceFactor = emerged/prior` floor 0.35 (`crop-zones.ts:1298-1305`); it multiplies `physicalQuality` (`agronomy.ts:1000-1003`), which feeds cumulative quality and harvest yield. Telemetry (`crustLossPct`, `emergedPlantsPerAcre`, `crustRain48hMm`) is written to the stand through `withStandTelemetry` (`agronomy.ts:1155-1169`, `crop-zones.ts:1243`) and surfaced by `get_field_status`.

**Broken / missing for an AI agent**

- The accumulator is a synthetic recursive decay, not the actual 48 h rainfall the observation publishes (`crop-zones.ts:1279` vs `agronomy.ts:817`); the >25 mm "48 h" label is therefore not a literal 48 h sum.
- Only the **first** pre-emergence event applies: once `stand.crustLossPct` is set, `crustLossFraction` is forced to 0 (`crop-zones.ts:1286-1289`), so multiple crusting days cannot compound.
- Legacy `crustingStandFactor` (`timing-curves.ts:193-205`) has no production caller; it is dead duplicate code beside the live emergence-loss curve.

**Fix.** Replace the recursive accumulator with `field.rainMmLast48h` and apply incremental loss until emergence ends; delete or explicitly re-export `crustingStandFactor` as an alias of the live curve to remove the dead seam.
