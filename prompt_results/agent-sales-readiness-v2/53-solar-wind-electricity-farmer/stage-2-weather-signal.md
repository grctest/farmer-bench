# Stage 2: Weather signal — The solar-wind-electricity farmer

**Stage verdict: works.** Seeded daily solar and wind are genuinely consumed by settlement; the prompt suspicion that revenue is flat regardless of weather is stale, but a 40% contracted floor keeps part of it flat.

## Intent from the design docs
`lat.md/weather.md#Daily weather` describes radiation that a weather-linked energy sale would use; `lat.md/enterprise-economics.md#Final energy settlement guards` describes the settlement guard. The audit asks whether `dailyWeather` is read by any settlement path.

## What the current source actually does
- **source-verified:** `settle_energy_contracts` (`src/farmbench/tools/registry/diversification.ts:211-227`) feeds `regimeWeatherForDay(state, day)` into `energySeasonSolarMjTotal(365, solar)` and `windSeasonMeanMs(365, wind)` -> `windResourceMultiplier`, then calls `settleEnergyContracts(state, clock, {solarMjSeasonTotal, windMultiplier})`.
- **source-verified:** `src/farmbench/engine/weather.ts#dailyWeather` is the underlying daily generator; `src/farmbench/engine/diversified-enterprises.ts:797-817` converts the season resource into metered kWh and pays `max(floorCents, meteredCents)`.
- **runtime-probed:** seed 1 settlement reports `solarMjSeasonTotal:6380.2`, `windMultiplier:0.7245`, `revenueCents:136112`. The published floor is `120000 * 0.4 = 48000`, so metered output exceeded the floor on this seed; weather is not advisory.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens53b.ts`
- Seed: `1`
- Observed ledger delta: cash +136,112; other_income +136,112 (metered settlement)
- Source symbols inspected: `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/diversified-enterprises.ts#ENERGY_CONTRACTED_FLOOR_SHARE`, `#settleEnergyContracts`, `src/farmbench/tools/registry/diversification.ts#settle_energy_contracts`, `lat.md/weather.md#Daily weather`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
