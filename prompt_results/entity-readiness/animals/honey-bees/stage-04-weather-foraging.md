# Stage 4 — Weather and foraging

**Verdict: Mostly functional.** Forage weather, bloom windows and near-bloom multiplier feed nectar and honey. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `forageWeatherFactor` from precip/temp/wind | `src/farmbench/engine/bees.ts:608-632` | source-verified |
| `apiaryBloomActive` from calibrated windows | `bees.ts:562-571`, `calibrated-livestock.ts:276-293` | source-verified |
| Nectar intake gated by bloom/weather | `bees.ts:325-354` (`updateColony` honey accrual) | source-verified |
| 1.15 near-bloom multiplier | `bees.ts:157-168`, `apiary.json:28` | source-verified |

## Full trace

- **Public tool / exact schema.** Weather from `dailyWeather(seed, day)`; placement factor persisted, not caller label.
- **Handler / engine mutation.** `updateColony` multiplies nectar flow by population/10000, health/100 and `forageWeather`; `apiaryBloomActive` gates windows.
- **Night caller.** Apiary night tick applies factors daily.
- **State + invariants.** `honeyKg`, `healthPct`, placement; bounded.
- **Observation / alert.** Forecast and bloom status published with pre-feed enabling tool.
- **Ledger / NAV.** Honey store value flows to NAV.
- **Exact source symbols.** `forageWeatherFactor` `bees.ts:608`; `pollinationFactor` `:574`; `effectiveHives` `:667`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Bad weather suppresses nectar and can push winter shortfall through `deriveWinterRisk`. Pass.
- No cosmetic-only status: factors change `honeyKg` and mortality paths.
