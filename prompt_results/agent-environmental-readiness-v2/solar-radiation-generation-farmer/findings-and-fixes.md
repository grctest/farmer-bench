# Findings and fixes — solar-radiation generation

Verdict **READY-WITH-GAPS**: radiation is real, seeded, forecast and priced into settled
revenue; the gaps are in early settlement, payback authority and missing counterfactual
evidence. Labels: source-verified / committed-artifact / historical.

## F1 [High] Settlement can price a full year on any day

- **Where:** `src/farmbench/tools/registry/diversification.ts` (order 132, `settle_energy_contracts`)
  calls `energySeasonSolarMjTotal(ENERGY_SETTLEMENT_DAYS, day → regimeWeatherForDay(...))`
  without bounding to the current day; `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`
  then stamps `lastSettledYearIndex`.
- **Why:** an agent can settle on day 1 using the whole year's weather (a free oracle over
  future radiation) and the year cannot settle again. It also contradicts the "one year of
  contracted revenue" description.
- **Fix:** pass only days `1..state.clock.day`, and either refuse before day 365 or return a
  partial settlement; key the once-marker on the observed range.
- **Evidence:** source-verified.

## F2 [High] Payback ignores metered output

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#energyPaybackYears` and
  `#energyNavDeltaCentsPerAcre` use `ENERGY_ECONOMICS` flat capital/annual revenue only.
- **Why:** a cloudy site, a low-performance site or a storm-damaged structure advertises the
  same payback as a perfect one; the agent cannot use payback to choose.
- **Fix:** compute from `lastSettledKwhGenerated × tariff` when present, else the flat quote,
  and label the basis.
- **Evidence:** source-verified.

## F3 [Medium] No solar-radiation counterfactual lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the claim that radiation is consequential rests on code reading, not on the
  committed paired evidence; the prompt notes the profit lens is a 1-day availability proxy.
- **Fix:** add a paired `solar_high`/`solar_low` lens over a converted energy site with a
  multi-day horizon and NAV metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (reference baseline).

## F4 [Medium] Contracted floor makes revenue partly radiation-independent

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#ENERGY_CONTRACTED_FLOOR_SHARE`
  (0.4) applied in `settleEnergyContracts`.
- **Why:** a zero-radiation year still pays 40% of the contracted allocation, so a bad
  solar year is cushioned and the radiation signal in profit is compressed.
- **Fix:** document the floor as a contract guarantee on the site record, or scale the floor
  by a minimum-availability factor so a non-generating site cannot collect it.
- **Evidence:** source-verified.

## F5 [Low] Energy economics are provisional engine constants

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS` ("provisional"
  in its own comment) is absent from `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`.
- **Fix:** register both rows (owner, issue, tolerance, source binding) so coverage checks can
  see them.
- **Evidence:** source-verified.

## F6 [Low] Solar forecast band shares the temperature error

- **Where:** `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` uses
  `temperatureSd × 0.3` for `solarMj`.
- **Fix:** give solar its own error scale and score interval coverage per variable.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `dailyWeather` produces varying `solarMj` from cloud/precip; forecast
  bands include `solarMj`.
- **source-verified** `convertFieldToEnergy` is a real mutation with ledger once keys.
- **source-verified** `settleEnergyContracts` prices season `solarMj` into kWh and posts once.
- **source-verified** `AMES_ANCHOR.solarMjPerM2PerDay` (15.3) anchors the fallback.
