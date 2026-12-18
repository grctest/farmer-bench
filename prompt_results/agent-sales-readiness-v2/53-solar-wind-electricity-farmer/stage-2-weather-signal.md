# Stage 2 - Weather signal

- Status: **works**. Radiation varies by day and is consumed by the energy
  settlement path; the contract is not flat over the normal resource range.
- Docs: `lat.md/weather.md` (Daily weather, Seed and rate authority),
  `lat.md/enterprise-economics.md` (Diversified enterprises).
- Seed: `1`. Probes: opening `get_enterprise_status`; settlement at day 365 with
  `runConfig.weatherSeed` `'1'` versus `'2'`.

## What works

- `src/farmbench/engine/weather.ts#dailyWeather` draws a seeded daily record:
  `solarMj = clearSkySolarMj(day) * cloudFactor / CLOUD_FACTOR_MEAN`, where
  `cloudFactor` falls with precipitation and a `solar-cloud` uniform (lines
  459-468), and `windMs` is `2 + 3 * uniform(..., 'day', 4)` plus a convective
  gust (lines 474-480).
- The settlement path consumes those values. In
  `src/farmbench/tools/registry/diversification.ts#settle_energy_contracts`,
  `regimeWeatherForDay` (lines 60-74) resolves each day through
  `src/farmbench/engine/weather.ts#weatherForRunDay` with
  `energyWeatherSeedForState` (the published `runConfig.weatherSeed`, never a
  caller value), `energySeasonSolarMjTotal` sums days 1..365
  (`src/farmbench/engine/diversified-enterprises.ts`, lines 870-883) and
  `windSeasonMeanMs` + `windResourceMultiplier` produce the wind factor
  (lines 144-163). `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`
  turns those into kWh (lines 947-985).
- `weatherForRunDay` delegates to `weatherForStateRead`, which applies the
  climate regime's solar/wind companions and the storm gust once
  (`src/farmbench/engine/weather.ts#resolveWeatherForDay`, lines 2052-2122).
- Probe (seed 1, 1-acre solar site, settlement at day 365 through the
  dispatcher): `solarMjSeasonTotal: 6561.5`, `windMultiplier: 0.694...`,
  `kwhGenerated: 17497`, `revenueCents: 69984`. With
  `runConfig.weatherSeed: '2'` on the same state: `solarMjSeasonTotal: 5614.7`,
  `revenueCents: 59888`. Weather changes settled cash.
- Directional sanity: `settleEnergyContracts` with `solarMjSeasonTotal: 5000`
  paid 53,328c, while 0 paid the 24,000c contracted floor
  (`ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` of the non-export allocation).

## What is broken or missing

1. **The weather read is tool-only, not a tick.** No engine system calls
   `settleEnergyContracts` (grep over `src/`: only
   `src/farmbench/tools/registry/diversification.ts`). The weather signal reaches
   cash only if the agent invokes the tool on the one due day - and the agent
   cannot observe the season-to-date resource (stage 1).
2. **Silent clear-sky fallback with a false provenance label.**
   `regimeWeatherForDay` swallows a weather failure and returns `undefined`;
   `energySeasonSolarMjTotal` then substitutes `fallbackClearSkySolarMj`
   (`src/farmbench/engine/diversified-enterprises.ts`, lines 857-883). The tool
   still reports `weatherSource: 'state'` (diversification.ts line 290). A
   degraded path is therefore presented as real weather.
3. **Floor flattens the signal in weak years.** Below roughly 2,250 MJ of season
   solar for a 1-acre solar site the contracted floor binds and weather no longer
   moves the contracted payment (the export half still does). That is the
   documented guarantee, but an agent cannot tell from any readout whether it is
   above or below the floor until settlement.

## Fix

- Return `weatherSource: 'state' | 'fallback'` (and a `fallbackDays` count) from
  `energySeasonSolarMjTotal`/`windSeasonMeanMs`; have
  `regimeWeatherForDay` report failures instead of swallowing them.
- Publish a season-to-date resource and floor-crossing estimate in the energy
  slice (stage 1 fix), so the weather signal is observable before day 365.
- Add a Night or deadline hook for the settlement day (stage 5), so weather
  actually reaches cash without a manual last-day call.
