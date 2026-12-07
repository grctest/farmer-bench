# Stage 1-2: Orientation and weather signal

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Orientation | `get_enterprise_status` (phase `*`) | `diversificationToolEntries` order 136, `registry.ts:191` | `invoke` builds energy readout | none (read) | none | reads `extendedSystems.diversified` | publishes `energyEconomics`, `energyWeather`, `energySiteStatus`, `decommissionLiabilityCents` | none | `registry/diversification.ts:425-558` | source-verified |
| Weather signal | `settle_energy_contracts` (phase `M/A/E`) | order 132 | computes season sums from `regimeWeatherForDay` | none until settlement | none | `state.climate.regime` | `energyWeather` in status | via settlement | `registry/diversification.ts:61-75, 262-297`; `engine/weather.ts:1932-1990` | source-verified |

## Trace

- Orientation is exposed and reachable: `get_enterprise_status` is a `*`-phase read tool and returns `energyEconomics` (capital, annual revenue, payback, NAV delta), `energyWeather` (today's `solarMj`, `windMs`, source `weatherForRunDay`), per-site status with condition, capacity, performance ratio, floor share, grid-export share and last-settled year, plus the total decommission liability (`registry/diversification.ts:454-505, 553-554`).
- The weather signal is real and varies by day: `dailyWeather` derives `solarMj` from a clear-sky envelope, cloud attenuation and precipitation, and `windMs` from seeded draws plus convective gusts (`engine/weather.ts:369-458`). `weatherForRunDay` layers the persisted climate regime, storm gust and regime solar/wind multipliers on top (`engine/weather.ts:1932-1990`).
- The weather signal is consumed by settlement: `settle_energy_contracts` sums `ENERGY_SETTLEMENT_DAYS` (365) solar readings and the wind mean through `regimeWeatherForDay`, then passes them into `settleEnergyContracts` (`registry/diversification.ts:269-284`; `engine/diversified-enterprises.ts:281`). This is not advisory-only.
- Gap carried to stage 3: the sum is over a fixed 365-day horizon regardless of the clock day, so the "season signal" is the whole year even on day 1 (`engine/diversified-enterprises.ts:281, 744-757, 804-812`).
