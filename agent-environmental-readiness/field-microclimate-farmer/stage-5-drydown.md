# Stage 5 — Drydown

The persona expects a field's drydown rate to change how fast grain moisture falls toward equilibrium after rain. Two moisture mechanics are live, but neither is per-field: standing-crop drydown uses a crop-level catalog rate and regional weather, while `aerationEquilibriumMoisturePct` is a post-harvest bin-fan calculation with no drydown-rate input at all.

## What works

- `aerationEquilibriumMoisturePct(airTemperatureC, relativeHumidityPct)` (`src/farmbench/engine/drying.ts:371-386`) produces a bounded 4–35 % equilibrium from air temperature and RH. It is genuinely wired: `aerateGrainLot` calls it at `drying.ts:619-622`, applies `aeratedMoisturePct` (`:389-409`) to the lot's moisture, charges fan cost to the ledger and writes the new moisture/grade back (`:632-665`). The tool is exposed as `manage_grain_storage action='aerate'` (`tools/registry/storage.ts:640-652`). Result data reports previous and new moisture and equilibrium (`:666-675`).
- Standing-crop moisture is also live: `estimateHarvestMoisture` (`crop-completion.ts:354-411`) walks maturity→harvest weather days, applies a `drydownRatePctPerDay` scaled by temperature and VPD, and rewets on rain (`harvest-moisture.ts:24-48,130-168`); it is called at harvest settlement (`:795-800`) and the moisture reaches the graded lot (`:897`) and result data (`:1036`).
- The humidity-aware variant uses generated RH rather than a neutral fallback (`harvest-moisture.ts:130-168`), so wet-vs-dry air affects the trajectory. [[lat.md/crops#Yield and harvest]]

## What is broken or missing for an AI agent

- **`FieldWeatherProfile.drydownRatePctPerDay` is inert.** It is declared at `weather.ts:336` and never read by any caller: no `fieldWeather` call supplies a profile (Stage 2). `fieldWeather` itself does not read it either — it only touches elevation/frost pocket and precipitation (`:348-394`).
- **The live rate is a crop constant, not a field trait.** `crop-completion.ts:366-410` takes `drydownRatePctPerDay` from `midpoint(profile.field_drydown_rate_pct_per_day)` in the **grain-handling catalog** — corn 0.5–0.8, soybean 1.0–1.5, winter wheat 1.0–1.8 points/day (`catalog/data/grain-handling.json`). Every field planting the same crop gets the same trajectory.
- **The trajectory ignores field weather and the climate regime.** `estimateHarvestMoisture` builds its weather series with `dailyWeather(seed, day)` (`crop-completion.ts:387`) — the pure regional generator — rather than `weatherForRunDay` or `fieldWeather`. Wet/dry regimes, field elevation-driven precipitation (dead anyway) and the ±1 °C field noise are all excluded from harvest moisture.
- **`aerationEquilibriumMoisturePct` is a different mechanic.** Its signature has no drydown rate: it models bin air (caller-supplied temperature/RH, neutral 50 % default at `drying.ts:618`), not standing grain in a field. Treating it as the section-4 drydown authority would conflate post-harvest aeration with field drydown.
- **No pre-harvest readout.** Nothing in `FieldObservation` (`observe.ts:173-190`) or `get_field_status` (`observability.ts:158-190`) reports standing moisture, drydown rate or days-to-target, so the agent cannot decide *when* to harvest a slow-drying field.

## How to fix

- Add `drydownRatePctPerDay` to `FieldState.microclimate` and pass it into `estimateHarvestMoisture` from the field at settlement (`crop-completion.ts:795-800`), with the grain-handling catalog value as the documented default when the profile is absent.
- Replace `dailyWeather(seed, day)` at `crop-completion.ts:387` with `fieldWeather(weatherForRunDay({...}), seed, field.id, day, field.microclimate)` so the same field-resolved weather that drives GDD drives moisture too.
- Add `estimatedStandingMoisturePct`, `fieldDrydownRatePctPerDay`, `daysToSafeMoisture` and `postRainRewetPct` to the field observation with a `harvest_field` alert once a field is within a harvest moisture window, so the agent can sequence slow-drying fields later.
- Keep `aerationEquilibriumMoisturePct` as the bin-aeration authority; do not overload it with field drydown. Add a two-field seeded test: same crop and regional weather, profiles 0.5 vs 1.5 points/day → different harvest moisture and different grade/dockage.

## Evidence

Source-verified: `weather.ts:336`; `drying.ts:371-409,586-676`; `storage.ts:640-652`; `crop-completion.ts:354-411,795-800,897,1036`; `harvest-moisture.ts:24-48,130-168`; `catalog/data/grain-handling.json` (14 profiles); `observe.ts:173-190`; `observability.ts:158-190`. Runtime probes unavailable (EIO); see folder README.
