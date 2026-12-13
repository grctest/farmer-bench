# Stage 5 - Settlement

Question: do varying electrons settle real revenue through `settleEnergyContracts` and `ENERGY_ECONOMICS`?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Real cash posting.** `settleEnergyContracts` (`src/farmbench/engine/diversified-enterprises.ts:855-1025`) posts one once-keyed ledger entry per site-year (`energy-settlement:<site>:<year>`, `energySettlementOnceKey` lines 464-470) from `other_income` to `cash` and updates `finance.cashCents` (posting 939-963, settled state 970-1007). A replay cannot pay twice because the once key is checked in `due` (lines 862-870) and in the ledger.
- **Radiation changes kWh.** For solar, `resourceKwh = energyKwhForDay(seasonSolarMj, capacityKw, performanceRatio)` (lines 899-906), and `energyKwhForDay` is `capacityKw * PR * solarMj / 3.6` (`src/farmbench/engine/diversified-enterprises.ts:110-120`). Structure condition derates it (`energyCapacityFactor`, lines 122-127, applied at 906).
- **Two outlets, no double pay.** 50% of generated kWh is the on-farm contracted share paid at settlement; the export share is credited to the power export meter (`ENERGY_GRID_EXPORT_SHARE`, line 282; `creditPowerExportMeter`) and cashed separately by `sell_power_export`/`settle_power_export` (`src/farmbench/tools/registry/diversification.ts:298-324`; `src/farmbench/engine/power-system.ts:600-660`), with a lien gate on both paths (`src/farmbench/tools/registry/diversification.ts:77-100`).
- **The contracted floor** is `annualRevenueCents * 0.4 * 0.5` (lines 913-920), so a weak year pays at least 24,000 c/acre-year for a 1-acre solar site.
- **Worked example (source arithmetic, not runtime):** at the Ames anchor (15.3 MJ/m2/day, 5,584.5 MJ/year), 1 acre solar = 12 kW x 0.8 x 5,584.5 / 3.6 = 14,892 kWh; contracted 7,446 kWh x 8 c = 59,568 c, above the 24,000 c floor; export 7,446 kWh x 8 c = 59,568 c. Total ~119,136 c/year against the published 120,000 c `annualRevenueCentsPerAcre`. The floor binds below roughly 40% of anchor radiation.

## What is broken or missing

1. **No day gate and no elapsed-day accounting.** The settlement sums days 1..365 (`ENERGY_SETTLEMENT_DAYS`, line 283; tool at `src/farmbench/tools/registry/diversification.ts:270-288`) regardless of `clock.day`, and `due` only checks the year index (lines 862-870). A day-1 call collects a full year of revenue computed from weather not yet experienced, and stamps `lastSettledYearIndex` (lines 981-1003). `get_enterprise_status` advertises `settlementDueDay: 365` (`src/farmbench/tools/registry/diversification.ts:500`) but nothing enforces it. SR-01.
2. **Mid-season conversions collect a full year.** `installedDay` is recorded (line 695) but never prorated; a site converted on day 300 settles the same 365-day total as one converted on day 1. SR-08.
3. **The tariff is a constant, not a contract.** `catalogPowerPrices()` is called with no catalog input (lines 908, 969), so buy/export are always the published 8 c/kWh (`src/farmbench/engine/power-system.ts:55-83`); `annualRevenueCents` is frozen at conversion from `ENERGY_ECONOMICS`. There is no contract id, term, counterparty or price to negotiate or inspect. SR-04.
4. **The floor pays without generation.** `max(floorCents, contractedKwh * price)` means a site with `conditionFactor = 0` (failed structure) still receives 24,000 c/acre-year, and any radiation below ~40% of anchor changes nothing. SR-04.
5. **No metered-output record on the contract.** The site stores `lastSettledKwhGenerated`, `lastSettledSolarMjTotal` and condition factor (lines 981-1003), but `get_enterprise_status.energySiteStatus` does not publish them; only `lastSettledYearIndex` and the wind multiplier (lines 479-505). The agent cannot see the metered result that determined revenue.

## Fixes

- Gate settlement on `clock.day >= ENERGY_SETTLEMENT_DAYS` (or settle only elapsed days and keep a season-to-date running total), and reject an early call with `enablingTool: 'advance_one_day'` and `dueDay`.
- Prorate by `installedDay` for a site's first settled year, or refuse settlement until the site has a full year installed.
- Introduce a persisted contract record per site (`contractId`, `priceCentsPerKwh`, `floorShare`, `termYears`) and resolve the price through it; publish it in `energySiteStatus`.
- Publish `lastSettledKwhGenerated`, `lastSettledSolarMjTotal` and `lastSettledConditionFactor` in `energySiteStatus` so the agent can reconcile revenue with radiation.
- Document the floor as a deliberate guarantee, or make it scale with realised contracted kWh.
