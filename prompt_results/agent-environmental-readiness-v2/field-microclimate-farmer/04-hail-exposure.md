# Stage 4 — Hail exposure

Does a field's hail risk multiplier change damage from the same swath?

## What works

- Ops-level hail damage is field-aware. `hailSwathIntensity` (`src/farmbench/engine/weather.ts:1519`) places a seeded band relative to the field centroid and returns 0..1; `hailDamageForField` (`weather.ts:1564`) multiplies regional intensity × swath intensity × `hailRiskMultiplier`, clamped 0..1.
- The agronomy loop applies exactly that chain for each field on a hail day (`src/farmbench/engine/agronomy.ts:1688-1722`), passing `microclimate.locationM` and `microclimate.hailRiskMultiplier`. Different fields therefore get different swath hits and different multipliers from one regional storm.
- `get_field_harvest_outlook` publishes `hailRiskMultiplier` per field so the agent can plan (`quotes.ts:1128`).
- Cell-level `standardCellWeatherFor` multiplies the swath by the shelter multiplier (`spatial/weather-field.ts:407-429`).

## What is broken or missing

- **Coupled cell path drops the multiplier by default.** In `updateDirtyChunks` the hail multiplier is passed into `cellDelta` only under `microclimateGridCouplingEnabled` (`grid-tick.ts:1240-1246`); without the flag, cell hail debit uses the regional swath with multiplier 1 even though the ops-level agronomy path used the profile. The same storm is priced differently at field and cell scope.
- `hailSwathIntensity` has a redundant guard: `if (perpendicular > width / 2) return 0;` is immediately followed by `if (perpendicular > width) return 0;` (`weather.ts:1553-1554`) — the second is unreachable. Cosmetic dead code, not a behavior bug.
- The multiplier is unbounded in `hailDamageForField` beyond `max(0, …)` on the low side (`weather.ts:1571`); the set tool clamps to 0..3 (`quotes.ts:1044-1052`) but catalog/identity profiles are trusted as-is.

## Evidence

- `src/farmbench/engine/weather.ts:1519` (`hailSwathIntensity`)
- `src/farmbench/engine/weather.ts:1564` (`hailDamageForField`)
- `src/farmbench/engine/agronomy.ts:1688`
- `src/farmbench/engine/spatial/grid-tick.ts:1240`
- `src/farmbench/engine/spatial/weather-field.ts:418`
