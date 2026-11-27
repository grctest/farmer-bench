# Audit: The field-microclimate farmer

## Verdict

**Partially ready.** Per-field frost, elevation, hail and drydown fields are real, are applied by the live weather/harvest paths, and are exposed by dedicated tools. Two mismatches matter: the prompt-cited `aerationEquilibriumMoisturePct` is not the drydown driver (drydown lives in `harvest-moisture.ts`), and the default opening state has exactly one field with a profile — differential outcomes across fields require the agent to price a `set_field_microclimate` tool call.

- **Lens:** per-field frost pockets, elevation, hail exposure and drydown making identical regional weather produce different field outcomes.
- **Method:** source-first. Root `README.md`, non-test `lat.md/` docs, then every cited symbol in `src/`. **Runtime-probed: none** (`bun` unavailable); claims **source-verified**.
- **Scope:** per-field profiles only; regional storm catalogs, irrigation hardware and marketing excluded.

## Stage documents

| Stage | Doc | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Works |
| 2. Field resolution | [stage-2-field-resolution.md](stage-2-field-resolution.md) | Works |
| 3. Frost and elevation | [stage-3-frost-and-elevation.md](stage-3-frost-and-elevation.md) | Works |
| 4. Hail exposure | [stage-4-hail-exposure.md](stage-4-hail-exposure.md) | Works |
| 5. Drydown | [stage-5-drydown.md](stage-5-drydown.md) | Works (mis-cited symbol) |
| 6. Differential harvest | [stage-6-differential-harvest.md](stage-6-differential-harvest.md) | Partial |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Unproven |

## Primary evidence

- Design: `lat.md/weather#Field weather` and `#Per-field weather and soil settlement`, `lat.md/spatial-realism`, `lat.md/crops`, `lat.md/tool-domains`, `lat.md/tool-catalog`.
- Engine: `src/farmbench/engine/weather.ts#fieldWeather` (:730), `#fieldWeatherProfileForField` (:789), `#frostPocketOffsetForProfile` (:687), `#hailDamageForField` (:1318); `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` (:156); `src/farmbench/engine/harvest-moisture.ts` (:30-174); `src/farmbench/engine/crop-completion.ts:1592-1603`.
- Tools: `src/farmbench/tools/registry/observability.ts#get_field_microclimate` (:2138), `src/farmbench/tools/registry/quotes.ts#set_field_microclimate` (:929).

Full ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
