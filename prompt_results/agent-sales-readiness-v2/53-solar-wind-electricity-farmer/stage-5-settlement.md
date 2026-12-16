# Stage 5 - Settlement

- Status: **works**, with a Medium proration defect.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (852-1023), `src/farmbench/tools/registry/diversification.ts#settle_energy_contracts` (261-295), `#creditPowerExportMeter`, `src/farmbench/engine/power-system.ts#settlePowerExport`.

## What works

- Revenue is posted to cash: per-site `postLedgerEntry` debits `cash` and credits `other_income` behind an `energySettlementOnceKey(site, yearIndex)`, so a replay cannot pay twice (`:936-955`).
- Revenue depends on generation: `kwhGenerated = round(resourceKwh × conditionFactor)` where `resourceKwh` comes from the season solar total or wind multiplier, and `conditionFactor` from the site structure's condition. A weak year settles at `max(floor, contractedKwh × buyCentsPerKwh)` with the floor at 40% of the contracted allocation (`:899-927`).
- Export kWh is credited to the separate power-export meter and cashed only by `sell_power_export`/`settle_power_export` (`power-system.ts#settlePowerExport`), so contracted and export revenue are split once.
- The tariff is catalog-backed (`catalogPowerPrices().buyCentsPerKwh`), never caller-supplied.

## What is broken

`ENERGY_SETTLEMENT_DAYS` is 365 and the season solar/wind total always sums days 1..365 (`energySeasonSolarMjTotal(365)`), with no reference to `site.installedDay`. A site converted on day 364 can settle the same day and collect a full year of resource; the settlement is per site-year, not proportional to the days the site existed.

## Fix

Prorate the season total by `(clock.day - site.installedDay + 1)/365` (and for wind, average only the elapsed days), or refuse settlement until the site has been installed for the settlement window.
