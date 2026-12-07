# Stage 4 — Weather dependence

## Stage question

Does solar generation consume the same seeded, regime-adjusted solar radiation the world and observations use, deterministically and observably as `solarMjToday`?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `dailyWeather`/`DailyWeather` exported; `solarMjToday` exposed on field status and `get_enterprise_status`. |
| Reachable | Pass | source-verified | State seed via `energyWeatherSeedForState`; climate regime from state. |
| Executed | Pass | source-verified | Tool loops days 1..365 and sums `solarMj`. |
| Effective | Pass | source-verified | Season total feeds `energyKwhForDay`. |
| Observable | Pass | source-verified | `solarMjToday` and `energyWeather` published. |
| Settled & durable | Pass | source-verified | `lastSettledSolarMjTotal` persisted on the site. |
| Repeatable | Pass | source-verified | Pure function of (seed, day, regime). |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| `DailyWeather` carries `solarMj`/`windMs` | `src/farmbench/engine/weather.ts#DailyWeather` lines 60-67 | source-verified | Confirmed. |
| Ames solar anchor 15.3 MJ/m²/day | `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` line 28 | source-verified | Confirmed. |
| Clear-sky curve anchor-normalized | `weather.ts#clearSkySolarMj` lines 359-366 (`CLEAR_SKY_SOLAR_MEAN_MJ = 8 + 24/π`) | source-verified | Confirmed. |
| Regime multipliers solar: drought ×1.15, wet ×0.7, heat ×1.1, cool ×0.85 | `weather.ts#applyClimateRegime` lines 1326, 1334, 1342, 1349; `REGIME_SOLAR_WIND` lines 2035-2038 | source-verified | Exactly the published values. |
| Multipliers applied once | `resolveWeatherForDay` lines 1962-1977 chooses either `applyClimateRegime` or `applyClimateRegimeState` (which applies `REGIME_SOLAR_WIND` once) | source-verified | No double application. |
| State weather path used | `diversification.ts#regimeWeatherForDay` lines 61-75 → `weatherForRunDay` (weather.ts:1932) → `weatherForStateRead` | source-verified | Confirmed. |
| Season total deterministic | `#energySeasonSolarMjTotal` lines 744-757 | source-verified | Sums 1..dayCount with fallback per missing day. |
| Fallback shares the anchor basis | `#fallbackClearSkySolarMj` lines 731-737 | source-verified | Normalizes by the same mean and anchor. |
| Observable today | `observe-views.ts` line 2243; `diversification.ts` lines 464-476 | source-verified | `solarMjToday: weatherView.solarMj`. |

## Trace

Seed `energyWeatherSeedForState(state)` (published `runConfig.weatherSeed` or stable hash of regime+field ids) → `weatherForRunDay({seed, climate, yearIndex, day})` → `weatherForStateRead` → `resolveWeatherForDay` → `dailyWeather(seed, day, climateToWeatherRegime(kind))` → regime composed by `applyClimateRegime`/`applyClimateRegimeState` → storm gust → `DailyWeather.solarMj` → summed over 365 days → `settleEnergyContracts` → `energyKwhForDay` → persisted `lastSettledSolarMjTotal` → observed as `solarMjToday`.

## Source-verified specifics and gaps

- Callers can never supply the seed: the tool derives it from state (diversification.ts:269-280).
- The prompt's regime values are exactly the source values (source-verified). No defect found in this stage.
- `solarMjToday` is the current-day value while settlement sums the whole year; that is documented intent (`ENERGY_SETTLEMENT_DAYS`, lines 275-281), not a mismatch.
