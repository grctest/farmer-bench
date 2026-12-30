# Stage 2 — Weather signal

**Question:** does `dailyWeather` radiation vary by day, and is it read by any
settlement path?

## Docs

- `lat.md/weather.md` — daily weather is seeded and reproducible; the solar and
  wind companions are part of the daily path (`REGIME_SOLAR_WIND`).
- `lat.md/enterprise-economics.md` (Final energy settlement guards) — the
  metered kWh authority reads the same weather basis; the solar fallback is
  anchor-normalized to the Ames irradiation anchor.

## Source trace

- `dailyWeather` — `src/farmbench/engine/weather.ts:460`. `solarMj` is computed
  per day from the clear-sky curve × a seeded cloud factor, and `windMs` from a
  seeded draw plus convective gust.
- `weatherForRunDay` — `src/farmbench/engine/weather.ts:2109` (regime-aware day
  lookup) → `resolveWeatherForDay` → `dailyWeather`.
- Live settlement callers:
  - manual tool: `regimeWeatherForDay` (`src/farmbench/tools/registry/diversification.ts:62`)
    → `energySeasonSolarMjTotal` / `windSeasonMeanMs` → `settleEnergyContracts`
    in the `settle_energy_contracts` handler (`diversification.ts:289`);
  - automatic year-end Night pass: `settleEnergyAtYearEndNight`
    (`src/farmbench/engine/systems.ts:146`, wired at `systems.ts:304`) with the
    same `weatherForRunDay` source.
- `settleEnergyContracts` — `src/farmbench/engine/diversified-enterprises.ts:1061`:
  solar kWh = `energyKwhForDay(seasonSolarMj, capacityKw, performanceRatio)`;
  wind kWh = `capacityKw * performanceRatio * 8760 * seasonWindMultiplier`.
  No caller-supplied weather is accepted; the seed comes from
  `energyWeatherSeedForState` (`diversified-enterprises.ts:147`).

## Runtime probe (`--seed 1`)

`probes/probe-energy-loop.seed1.out`:

- Solar over 365 days: min 6.2, max 25.4 MJ/m², **134 distinct values**,
  season total 6561.5 MJ/m².
- Wind over 365 days: min 2.1, max 12.5 m/s, **59 distinct values**, season
  mean 4.164 m/s (multiplier 0.694).
- Settled site stores `lastSettledSolarMjTotal: 6561.5` and
  `lastSettledKwhGenerated: 17497` — the observation's daily weather and the
  settlement's season total are the same series.
- Cross-seed check: seed 2 solar total 5614.7 → 14,973 kWh → `revenueCents:
  59888`, versus seed 1 `69984`. The settlement is not flat.

## Verdict

**Pass.** Daily radiation varies and is consumed by both the manual and
automatic settlement paths. There is no advisory-only weather reading.

## What works

- Deterministic, seeded daily solar/wind variation.
- Same weather authority for observation and settlement.
- Seasonal total is persisted on the site (`lastSettledSolarMjTotal` /
  `lastSettledWindMultiplier`), so an agent can audit the settled resource.

## What is broken/missing

None. The only caveat is documentation framing: `lat.md/enterprise-economics.md`
still calls the economics "provisional"; this is a calibration flag, not a dead
seam.

