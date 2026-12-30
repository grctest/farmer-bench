# 05 — Contract settlement

## Stage verdict

**Fully functional** (source-verified + source-arithmetic). The annual
settlement pays the contracted allocation at the published 8¢/kWh tariff, honours
the 40% contracted floor, credits the export meter exactly once, and a second
call in the same year returns `ALREADY_SETTLED` without paying. The only
stage-8 gap is the absence of a deadline alert.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Public tool | `settle_energy_contracts`, diversification order 132, phase `M/A/E`, one registration | source-verified |
| Due day | `clock.day < ENERGY_SETTLEMENT_DAYS (365)` → `NOT_DUE` | source-verified |
| Floor authority | `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (published constant) | source-verified |
| Tariff authority | `catalogPowerPrices().buyCentsPerKwh` = `POWER_BUY_CENTS_PER_KWH` = 8 | source-verified |
| Floor basis | `floorCents = round(annualRevenueCents × 0.4 × (1 − 0.5) × operatingFraction)`; contracted revenue = `max(floorCents, contractedKwh × 8)` | source-verified |
| Export split | `exportKwh = round(kwh × 0.5)`; `contractedKwh = kwh − exportKwh`; export goes to the meter, not cash | source-verified |
| Once per site-year | `energySettlementOnceKey(site, yearIndex)` + `lastSettledYearIndex` guard; second call → `ALREADY_SETTLED` | source-verified |
| Night auto-pass | `systems.ts#settleEnergyAtYearEndNight` runs on the night of day 365 in the `finance` tick slot; emits notice `ENERGY_AUTO_SETTLED` | source-verified |
| Second-year persistence | `lastSettledYearIndex` excludes the settled year; the next year draws a new once key; installed-year sites are prorated only in their install year | source-verified |
| Committed tests | `tests/energy-settlement.test.ts` (ALREADY_SETTLED, employer second call), `tests/unit/energy-fixes-export.test.ts` (one settlement pays once; year-end auto-settle) | committed-artifact |

## Below/above-floor counterfactual (source arithmetic)

One wind acre, full year, condition 100, floor = `160,000 × 0.4 × 0.5 = 32,000¢`:

| Scenario | kWh | Export | Contracted | Contracted cash | Floor case |
|---|---|---|---|---|---|
| Audit seed, neutral (`windMultiplier 0.7132`) | 13,120 | 6,560 | 6,560 | 52,480¢ | **above** floor |
| Weak resource (`windMultiplier` clamped to 0.4) | 7,358 | 3,679 | 3,679 | 29,432¢ | **floor** pays 32,000¢ |
| Storm write-down (`conditionFactor 0.2`, neutral) | 2,624 | 1,312 | 1,312 | 10,496¢ | **floor** pays 32,000¢ |

A second `settle_energy_contracts` call in the same year sees no due sites
(already stamped) and returns `ALREADY_SETTLED` with no ledger entry. The
export half is credited to `state.power.exportMeterKwh` by
`creditPowerExportMeter` and is only paid by `settle_power_export`.

## Trace

`settle_energy_contracts.invoke` → `settleEnergyContracts(state, clock,
{solarMjSeasonTotal, windMultiplier})`. For each site whose
`lastSettledYearIndex !== clock.yearIndex` and once-key is unused, the engine
computes the settlement, posts `cash` / `other_income` with the site-year once
key, credits the export meter (`creditPowerExportMeter`), stamps the site
(`lastSettledYearIndex`, `lastSettledKwhGenerated`, `lastSettledSolarMjTotal`,
`lastSettledWindMultiplier`) and, at end of day, `assertDiversifiedState`
bounds the stamps. A second invocation returns `ALREADY_SETTLED`.

## Gaps

- No deadline alert in `buildObservation` (EN-WIN-03).
- `NOT_DUE` reports `enablingTool: 'settle_energy_contracts'` (self), which is
  not an actionable next step (EN-WIN-09).
