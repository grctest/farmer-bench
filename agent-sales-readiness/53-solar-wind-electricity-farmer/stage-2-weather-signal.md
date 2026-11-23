# Stage 2 — Weather signal

The prompt's core question is whether daily radiation is merely a reading or actually reaches settled revenue. For **solar**, the answer is that it reaches revenue: `dailyWeather` solar varies day to day and by climate regime, and `settle_energy_contracts` sums `weatherForRunDay(...).solarMj` over the season before metering kWh. For **wind**, the answer is that no weather value is consumed at all — generation is a fixed `capacityKw * performanceRatio * 8760` constant.

## What works

- `dailyWeather(seed, day)` (`src/farmbench/engine/weather.ts:304-379`) computes a per-day `solarMj` from a clear-sky sine envelope `clearSkySolarMj` (`:289-301`) scaled by a cloud factor that depends on that day's precipitation and a dedicated `solar-cloud` RNG draw (`:340-349`). It therefore genuinely varies day to day and is seeded/replayable. [[lat.md/weather#Daily weather]]
- `weatherForRunDay` (`weather.ts:1360-1397`) layers the persisted climate regime onto the daily path; `REGIME_SOLAR_WIND` gives solar multipliers from 0.7 (wet) to 1.15 (drought) (`:1400-1412`). The seed-1 direct probe summed 6380 MJ of solar over 365 days versus 5542 MJ under the `'farmbench'` seed — an 838 MJ (~15%) seed-driven difference, so the signal is real and material.
- The settlement tool actually reads this value: `diversification.ts:114-129` calls `weatherForRunDay({ seed, climate: state.climate, yearIndex, day }).solarMj` for each day and feeds the total into `energySeasonSolarMjTotal`, then `settleEnergyContracts(state, clock, seasonSolarMj)` (`:130`).
- There is a second, indirect weather path for both technologies: storm events (`fire`, `hail`, `derecho`, `blizzard`, `winter_storm`) call `applyStructureWeatherDamage` on all structures (`src/farmbench/engine/events.ts:529-536`, event ids at `src/farmbench/engine/infrastructure-assets.ts:24-30`), which lowers energy-structure condition (`:341-395`) and therefore `energyCapacityFactor` in settlement (`diversified-enterprises.ts:574-575`).

## What is broken or missing for an AI agent

- **Wind never consumes weather.** `settleEnergyContracts` uses `resourceKwh = capacityKw * performanceRatio * 8760` for wind (`diversified-enterprises.ts:576-579`); `dailyWeather.windMs` and `REGIME_SOLAR_WIND.windMultiplier` (`weather.ts:1400-1412`) are not read by any settlement path. A "wind electricity" persona therefore sees a permanently flat contract regardless of windy or calm days.
- **The weather seed that settlement uses is hidden and can disagree with observed weather.** See F-02 and stage 6: the seed defaults to `'farmbench'` (`diversification.ts:114`), not the run seed `'1'`, so the radiation summed at settlement can differ from the radiation the agent observed on its actual seed — a measured 13% revenue difference (stage 5).
- **Settlement day silently changes the signal.** `energySeasonSolarMjTotal(clock.day, ...)` sums only days 1..settlement-day (`diversification.ts:115-116`, `diversified-enterprises.ts:528-541`), so settling in mid-season meters a partial year. No observation or tool warns the agent to wait for day 365.

## How to fix

- Integrate wind from `weatherForRunDay(...).windMs` (e.g. a capacity-factor curve) instead of the 8760 constant, or document wind as contractually flat and remove the unused `windMultiplier` from the regime table.
- Derive the settlement seed from the run/session (F-02) so observed and settled weather are the same path, and assert that `lastSettledSolarMjTotal` equals the observed season total under the run seed.
- Surface `seasonSolarMjToDate`, `settlementDay`, and a "defer until day 365" hint in `get_enterprise_status`/observation.

## Evidence

Source-verified: `weather.ts:289-301,304-379,1360-1397,1400-1412`; `diversification.ts:114-130`; `diversified-enterprises.ts:528-541,574-579`; `events.ts:529-536`; `infrastructure-assets.ts:24-30,341-395`. Direct seed-1 probe: season MJ 6380 (`seed '1'`) vs 5542 (`'farmbench'`). Wiki: [[lat.md/weather#Daily weather]], [[lat.md/weather#Climate regimes]], [[lat.md/events-markets#Markets and prices]].
