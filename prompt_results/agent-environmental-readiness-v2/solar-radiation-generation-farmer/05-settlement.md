# Stage 5 — Settlement

Question: do varying electrons settle real revenue?

## What works

- **source-verified** `src/farmbench/tools/registry/diversification.ts` (order 132, lines 258–297)
  computes `seasonSolarMj = energySeasonSolarMjTotal(365, day → regimeWeatherForDay(state, day)?.solarMj)`
  and a wind multiplier from the same regime-adjusted source, then calls `settleEnergyContracts`.
- **source-verified** settlement is day-gated: `settleEnergyContracts` returns `NOT_DUE` before day 365
  (`src/farmbench/engine/diversified-enterprises.ts:920-932`), so an early call cannot bank future
  weather. Pinned by `tests/unit/energy-fixes-weather.test.ts` and
  `tests/unit/engine/diversified-enterprises.test.ts`. [source-verified + committed-artifact]
- **source-verified** `settleEnergyContracts` computes per site
  `resourceKwh = capacityKw × performanceRatio × seasonSolarMj / 3.6` for solar (8760 h × wind
  multiplier for wind), rounds it through `conditionFactor`, splits `exportKwh = kwh × 0.5` vs
  contracted kWh, and pays `max(floorCents, contractedKwh × buyCentsPerKwh)` (lines 944–985).
- **source-verified** each site-year posts once behind `energySettlementOnceKey`, stamps
  `lastSettledYearIndex`/`lastSettledSolarMjTotal`/`lastSettledKwhGenerated`/`lastSettledConditionFactor`
  (lines 990–1058), and the exported share is credited to the power-export meter
  (`creditPowerExportMeter`) rather than paid twice; the meter is cashed by
  `sell_power_export`/`settle_power_export` (`power-system.ts:632-757`).
- **source-verified** regime multipliers flow through `weatherForRunDay`, so a wet year (solar ×0.7)
  settles fewer kWh than a drought year (×1.15) at the same site.

## Gaps

- **A mid-season installation still settles a full year** (F1): the day gate checks the clock, not the
  site's `installedDay`/`installedYearIndex`, and the tool sums all 365 days. A site converted on day 300
  collects a full annual contract on day 365, and the once marker (keyed on `yearIndex`) banks it.
- **The floor is independent of generation and condition** (F4): 20% of the annual contract is paid even
  at zero output or condition 0.
- **The result is farm-wide only** (N6): no per-site kWh/revenue rows, and `conditionFactor` reports only
  `settlements[0]`.
- **Missing weather silently falls back** (N7): `regimeWeatherForDay` swallows errors and
  `energySeasonSolarMjTotal` substitutes the clear-sky curve with no disclosure.
- **No settlement deadline/alert** (N5): a missed day 365 forfeits the year; `NOT_DUE` points
  `enablingTool` at `settle_energy_contracts` itself. The export share lands in
  `power.exportMeterKwh`, which is not a NAV bucket, so unsold export is also lost at year end with no
  reminder.
- **The site's generation never supplies farm load** (N3): it only credits the export meter, while
  irrigation power is priced separately at 12c.
- **Biogas settlement has no day gate** (N11), unlike energy.

## Fix

- `settleEnergyContracts`: price only the site's operating days (or prorate), key the once marker on the
  observed range, and return `operatingDays`.
- `settleEnergyContracts`: scale the floor by a minimum-availability/condition factor and document the
  guarantee.
- Return per-site rows (`siteId`, `kwhGenerated`, `contractedKwh`, `exportKwh`, `floorApplied`,
  `revenueCents`, `conditionFactor`) in the result data.
- Add a named deadline/alert for day-365 settlement with `enablingTool: 'settle_energy_contracts'`.
