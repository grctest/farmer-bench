# Stage 03 — Generation physics — solar array

Gate classification: **Partial (Effective partial because of season window F-06; other gates pass)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `energyKwhForDay = capacityKw × PR × solarMj / 3.6` | `diversified-enterprises.ts#energyKwhForDay:106-115` |
| source-verified: capacity/PR from profile and stored on the site | `diversified-enterprises.ts#ENERGY_METER_PROFILES:97`, `#convertFieldToEnergy:633-636` |
| source-verified: `energyCapacityFactor = clamp(condition/100,0,1)` | `diversified-enterprises.ts#energyCapacityFactor:118-121` |
| source-verified: integer kWh and cents at settlement | `diversified-enterprises.ts#settleEnergyContracts:773-789` |
| source-verified: tool passes no caller kWh | `diversification.ts#settle_energy_contracts:125-164` |
| source-verified: solar uses season-to-date sum, wind uses 8760 h | `diversification.ts:139-148`, `diversified-enterprises.ts:769-772` (F-06) |
| committed-artifact: metered settlement should be deterministic | `lat.md/weather.md#Seed and rate authority:35` |

## Full implementation trace

Public tool/action: `settle_energy_contracts` (markets, M/A/E, order 132) is the only tool that reaches generation.
Schema/registration: one entry `diversification.ts#diversificationToolEntries:116-166`; no arguments required; closed fallback schema derived from `COMMON_TOOL_ARG_KEYS`, so a caller cannot supply kWh through the declared schema.
Availability: no state predicate; exposed in M/A/E even with no sites (handler then returns `NO_ENERGY_SITES` with `enablingTool: 'convert_field_to_energy'`).
Handler → engine mutation: handler derives `seed = energyWeatherSeedForState(state)` (published `runConfig.weatherSeed` preferred), samples `weatherForRunDay` for days 1..`clock.day`, sums `solarMj` via `energySeasonSolarMjTotal`, computes wind multiplier separately, then calls `settleEnergyContracts` with an `EnergySettlementWeather` object — never with caller kWh or price.
Engine mutation: per site, `capacityKw` and `performanceRatio` come from stored fields or profile fallback, structure condition from `state.structures`, `resourceKwh = energyKwhForDay(seasonSolarMj, capacityKw, PR)` for solar, `kwhGenerated = round(resourceKwh × conditionFactor)`, export kWh = round(0.5 × kwhGenerated), revenue = max(40% × annualRevenue, kwh × buy tariff). Persisted fields `lastSettledKwhGenerated`, `lastSettledConditionFactor`, `lastSettledSolarMjTotal` record the metered truth.
Scheduler/Night: settlement is synchronous; no scheduler work order. `runNightAutomations`→`advancePowerNight` only advances outages, not generation.
Observation/alert: `get_enterprise_status` returns the persisted meter fields; `buildObservation` has no kWh readout; `profit-opportunities.ts#sell_power_export:351` advertises the wrong enabling tool (F-08).
Ledger/NAV/settlement: one `cash` debit / `other_income` credit for contracted revenue; `creditPowerExportMeter` adds export kWh to state; structure condition already prices NAV through `scoring.ts#environmentalQualityBreakdown:336`.
Invariants: site fields checked by `assertDiversifiedState`; meter fields are not validated (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

The formula, integer rounding, condition derate and caller-proof settlement are implemented. The solar summation window (day count = current day, not 365) makes output depend on when the agent calls settlement (F-06), so physics is only partially effective.
