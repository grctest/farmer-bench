# Stage 2 — Field resolution

A regional forecast must resolve to field-level weather through each field's location and profile. The engine has the resolution functions, but the wiring stops at the field id: a seeded random offset is applied, while the documented profile is never supplied and the forecast tool ignores `field_id`.

## What works

- `fieldWeather(weather, seed, fieldId, day, profile?)` (`src/farmbench/engine/weather.ts:348-394`) validates its inputs and derives per-field draws on the `weather` stream keyed by `(seed, day, fieldId, index)` (`:45-47`). It adds `tempOffset ∈ [-1, +1] °C` to both `tMinC`/`tMaxC` and scales precipitation by `0.8–1.2`, so two fields under the same regional day already see slightly different weather.
- `weatherForRunDay` (`weather.ts:956-971`) layers the persisted or per-year climate regime onto `dailyWeather` and is the weather source used by agronomy (`agronomy.ts:514-515`), preserving determinism across subsystems. [[lat.md/weather#Daily weather]] [[lat.md/weather#Climate regimes]]
- Field-local weather is consumed in several live paths: the agronomy field pass uses `localWeather` for soil flux, GDD, pollination, tile blowout and frost kill (`agronomy.ts:551-559,694-742,1046-1052`); `scouting.ts:103-115` accumulates 7-day rain/ET; `tools/registry/field-work.ts:515-525,1473-1483` sums past precipitation for spray/fertilize advice; `spray-ticket-terms.ts:231-237` derives wind and rain for a spray ticket.
- `fieldLocationFromId` (`weather.ts:720-732`) deterministically maps a field id to a stable `xM,yM` centroid in [-5000, 5000]² via FNV-1a; `hailSwathIntensity` uses it as the default geometry source (`weather.ts:755`).

## What is broken or missing for an AI agent

- **The profile argument is dead at every call site.** `fieldWeather` declares `profile?: FieldWeatherProfile` (`weather.ts:353`), but all four production callers pass exactly four arguments: `agronomy.ts:551-556` and `:1185-1190`, `scouting.ts:103-113`, `field-work.ts:515-525` and `:1473-1483`, `spray-ticket-terms.ts:231-236`. A whole-tree search finds `relativeElevationM`, `frostPocketOffsetC`, `drydownRatePctPerDay` and `hailRiskMultiplier` only in `weather.ts` (their declaration/uses). The elevation and frost-pocket block at `weather.ts:369-384` therefore never executes in a run.
- **"Field resolution" is really id-hashed noise.** `fieldWeather` does not call `fieldLocationFromId`; `fieldId` is used only as an RNG coordinate (`:45-47`), so the "location" the persona reads is not the location that drives weather. There is no catalogued field geolocation to read.
- **The public forecast ignores the field.** `get_weather_forecast`'s schema advertises `field_id` (`input-schema-fallbacks.json`), yet its handler reads only `days`, `seed` and sensor state (`observe.ts:418-480`). No tool calls `fieldWeather` to return a field-resolved forecast, so the agent cannot plan differential risk from the public surface.
- **Per-cell inputs are dead or duplicated.** `cellWeatherInputs` (`spatial/weather-field.ts:141-156`) has no callers. Its mesh partners `cellDelta` and `hailSwathForDay` are called from `spatial/grid-tick.ts:98,401,421`, but `grid-tick.ts:431-433` inlines the same precip/temperature arithmetic instead of calling `cellWeatherInputs`. The whole grid path is gated off on `standard` runs (`grid-tick.ts:209-214,670`), which is the leaderboard default. [[lat.md/spatial-realism#Grid truth]]
- **No enabling tool or alert** advertises that per-field weather exists; [[lat.md/tool-domains#Schema fallbacks]] describes a fallback surface that here has no microclimate keys.

## How to fix

- Carry `field.microclimate` (`FieldWeatherProfile`) into every `fieldWeather` call listed above. Prefer one helper `weatherForField(state, field, day)` that calls `weatherForRunDay` then `fieldWeather(..., field.microclimate)` so the profile cannot be dropped again; keep `fieldLocationFromId` as the default `locationM`.
- Add a field-aware `get_weather_forecast` (or `get_field_forecast`) that accepts `field_id` and returns fieldWeather-derived intervals, and publish the resolved `tMinC` per field in `get_field_status`.
- In `spatial/grid-tick.ts:431-433`, call `cellWeatherInputs(dayPrecipMm, dayTMinC, dayTMaxC, delta)` instead of duplicating its math, so the documented symbol is the single authority ([[lat.md/spatial-realism#Grid truth]]).

## Evidence

Source-verified: `weather.ts:45-47,348-394,720-732,956-971`; `agronomy.ts:514-515,551-559,694-742,1185-1190`; `scouting.ts:103-115`; `field-work.ts:515-525,1473-1483`; `spray-ticket-terms.ts:231-237`; `spatial/weather-field.ts:141-156`; `spatial/grid-tick.ts:98,209-214,401,421,431-433,670`; `observe.ts:418-480`; `input-schema-fallbacks.json`. Runtime probes unavailable (EIO); see folder README.
