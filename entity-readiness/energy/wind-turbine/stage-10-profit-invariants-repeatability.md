# Stage 10 — Profit, invariants and repeatability — wind turbine site

Gate classification: **Partial (technically source-reachable; economically negative within horizon)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 1,400,000¢/acre capital, 160,000¢/acre revenue | `diversified-enterprises.ts#ENERGY_ECONOMICS:87` |
| source-verified: 6 kW/acre, PR 0.35, 8760 h basis | `diversified-enterprises.ts#ENERGY_METER_PROFILES:98`, `#settleEnergyContracts:769-772` |
| source-derived arithmetic: 8.75-year simple payback | `diversified-enterprises.ts#energyPaybackYears:364-367` |
| source-verified: year stamps and meter totals persist | `EnergySite:224-231`, `PowerState:22-31` |
| source-verified: invariants after every tick | `tick.ts#runTick:99-104` |
| committed-artifact: 365-day horizon | `lat.md/glossary.md:9`, `README.md:3-5` |

## Full implementation trace

Public tool/actions: `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`/`settle_power_export`, `get_enterprise_status`, `advance_one_day`/`end_phase`.
Schema/registration: one entry each; generated closed schemas; dispatcher horizon guard at `dispatcher.ts:1217-1234` caps the run at the final absolute day.
Availability: M/A/E mutations, `*` reads; no hidden enabling tool for the first settlement beyond the status/observation gap (F-09).
Handler → engine mutation: conversion posts capital + liability and creates site/structure; settlement posts contract cash and credits the export meter; export settlement posts once. No Night auto-settlement.
Engine mutation: `lastSettledYearIndex`, `lastSettledWindMultiplier`, `lastSettledKwhGenerated`, `exportedKwh`, `exportCreditTotalCents` persist across ticks and years unless `reportGridOutage` clears them (F-02).
Scheduler/Night: canonical tick order includes climate/events/markets/finance/scoring/observation; `runNightAutomations` advances outages and wear.
Observation/alert: status shows persisted fields; no due day/floor/multiplier (F-09); `solarMjToday` not the wind signal (F-07).
Ledger/NAV/settlement: cash posted per settlement; structure value + payable + cash drive NAV; power bucket neutral with no producer.
Invariants: hub passes for legal states; meter unchecked (F-10).

## Economic reconciliation (source-derived, not runtime)

Assumptions: 1 staged acre, mean 6 m/s (multiplier 1), condition 100, settlement after a full year, 8¢/kWh. kWh = 6 × 0.35 × 8760 ≈ **18,396**; metered ≈ 147,000¢, above the 64,000¢ floor; export ≈ 9,198 kWh ≈ 73,600¢; total revenue ≈ 220,800¢ against 1,400,000¢ capital and a 140,000¢ decommission payable → first-year cash ≈ **−1,179,200¢**; NAV delta ≈ 840,000 + 220,800 − 1,400,000 − 140,000 = **−479,200¢**. Simple payback = 1,400,000/160,000 = **8.75 years**, beyond the 365-day horizon. Below-floor case (3 m/s, clamped multiplier 0.4) pays the 64,000¢ floor. These are arithmetic bounds, not a measured season.

Technical support: **Partially functional**. Economic viability: **Not profitable within one horizon**; no single-seed runtime proof.
