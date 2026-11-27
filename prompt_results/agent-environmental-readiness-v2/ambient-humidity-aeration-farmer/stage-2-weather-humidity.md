# Stage 2 — Weather humidity (ambient-humidity aeration farmer)

## Design intent

`lat.md/weather.md#Daily weather` states that seeded daily weather produces temperature, precipitation and humidity, with `relativeHumidityForDay` deriving humidity and a calibrated Ames anchor/Markov generator driving the live series.

## Exposed / reachable / functional — fully ready

- `relativeHumidityForDay(seed, day, {tMinC,tMaxC,precipMm})` (`src/farmbench/engine/weather.ts#relativeHumidityForDay:413-444`) computes a diurnal/heat/wet-day/seeded-anomaly model bounded to 30–98% with its own `humidity` RNG coordinate. It is called inside `dailyWeather` (`weather.ts:380-393`), so every real weather day carries a distinct RH.
- `weatherForRunDay` (`weather.ts#weatherForRunDay:1465-1499`) builds the regional day and applies the climate regime; both `applyClimateRegime` (`:1055-1062`) and `applyClimateRegimeState` (`:1446-1449`) **recompute** `relativeHumidityPct` from the regime-adjusted temperature/precipitation via `relativeHumidityForDay`, so humidity is not a static neutral value.
- The live aeration tool reaches this series: `manage_storage action=aerate` calls `storageWeather(state, context?.seed)` (`src/farmbench/tools/registry/storage.ts:630-633`), which calls `weatherForRunDay` with `seed`, `yearIndex`, `day` (`storage.ts:56-81`). The dispatcher supplies `seed: session.run.seed` (`src/farmbench/runner/dispatcher.ts:1373`), so the humidity is the real seed-1 series, not the `'farmbench'` default.
- `storageAirForDay` (`engine/storage-logistics.ts#storageAirForDay:110-148`) resolves caller overrides → real weather → neutral fallback and publishes `source: 'caller'|'weather'|'default'`; the aerate result echoes `airSource` and `relativeHumidityPct` (`storage.ts:655`).

## Broken / missing for an AI agent

- Residual inconsistency only: `aerateGrainLot` uses `input.relativeHumidityPct ?? 50` (`drying.ts:901`) while the documented neutral day is `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` (`weather.ts:90`, `storage-logistics.ts:10`). In the live tool path the humidity is always supplied from weather, so the 50% fallback is unreachable; a direct engine caller would still get the conflicting value (Low; see findings).

## How to fix

Unify the fallback constant inside `aerateGrainLot` on `NEUTRAL_RELATIVE_HUMIDITY_PCT`, and add a seeded test asserting two different humidity days produce different equilibrium targets through the `manage_storage` tool (not just the helper).
