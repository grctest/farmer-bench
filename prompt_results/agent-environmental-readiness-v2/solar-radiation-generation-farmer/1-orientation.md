# Stage 1 - Orientation

Question: does the agent see panel capacity, contract terms and daily `solarMj` before it commits capital?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Daily solar is visible.** The observation carries today's weather including `solarMj` (`src/farmbench/engine/observe.ts:2561` in the weather block) and `get_field_status` reports per-field `solarMjToday` (`src/farmbench/engine/observe.ts:1115`).
- **Enterprise status is one call.** `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts:424-520`) reports:
  - `energyEconomics` per technology: `capitalCentsPerAcre`, `annualRevenueCentsPerAcre`, `paybackYears`, `navDeltaCentsPerAcre` (lines 450-461);
  - `energyWeather`: `day`, `solarMjToday`, `windMs`, `settlementDays: 365`, `source: 'weatherForRunDay'`, `enablingTool` (lines 462-477);
  - `energySiteStatus`: per site `capacityKw`, `performanceRatio`, `conditionFactor`, `contractedFloorShare`, `gridExportShare`, `settlementDueDay: 365`, `lastSettledYearIndex`, decommission liability (lines 478-507);
  - the raw `diversified` seam with each site's `capitalCents`, `annualRevenueCents`, `acres`, `installedDay`.
- **Capital decision support exists before conversion:** `energyConversionQuote` (`src/farmbench/engine/diversified-enterprises.ts:168-217`) returns capital, annual revenue, cash and line, and affordability; the conversion tool returns `paybackYears`, `navDeltaCents` and decommission liability (`src/farmbench/tools/registry/diversification.ts:240-258`).
- **The observation names the count:** `diversified.energySites` in the observation summary (`src/farmbench/engine/observe.ts:2552`).

## What is broken or missing

1. **No contract terms.** The "contract" is not an object: `annualRevenueCents` is fixed at conversion from `ENERGY_ECONOMICS` (`src/farmbench/engine/diversified-enterprises.ts:85-94,678-680`) and settlement prices kWh at a constant engine tariff (`catalogPowerPrices()` called with no catalog at lines 908 and 969, so always the published 8 c/kWh, `src/farmbench/engine/power-system.ts:55-83`). There is no contract id, term, counterparty or per-site price to inspect. SR-04.
2. **`settlementDueDay: 365` is advertised but not enforced** by `settle_energy_contracts` (see [5-settlement.md](5-settlement.md), SR-01).
3. **`navDeltaCentsPerAcre` overstates the immediate NAV change.** It adds one year of `annualRevenueCents` that is not booked at conversion (`src/farmbench/engine/diversified-enterprises.ts:384-398`); the structure is booked at 60% resale and the decommission payable at 10%, so the immediate NAV step is `-450,000` c/acre for solar while the tool reports `-330,000`. SR-06.
4. **No forecast in the orientation surface.** The observation publishes a bounded forecast band, but `get_enterprise_status` gives only today's `solarMjToday`; there is no solar-specific outlook for the settlement window, and settlement would not use it anyway (SR-05).

## Fixes

- Persist a per-site contract record (`contractId`, `priceCentsPerKwh`, `floorShare`, `termYearIndex`) and publish it in `energySiteStatus`; stop calling `catalogPowerPrices()` without a catalog-backed price or document that 8 c/kWh is the engine tariff.
- Gate the settlement call on `clock.day >= ENERGY_SETTLEMENT_DAYS` (or prorate) so the advertised due day is real.
- Rename `navDeltaCents` to `firstYearProjectedDeltaCents` or recompute it as `resale + decommission - capital` to match what the state actually books at conversion.
- Add the solar outlook (forecast band) to `energyWeather` so the agent can compare expected radiation with the anchor before converting.
