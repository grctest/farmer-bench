# Stage 10 — Profit, invariants and repeatability — solar array

Gate classification: **Partial (technical loop source-reachable; economic viability negative within horizon)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 900,000¢/acre capital and 10% decommission | `diversified-enterprises.ts#ENERGY_ECONOMICS:86`, `#DIVERSIFIED_DECOMMISSION_SHARE:264` |
| source-verified: 40% floor, 50% export, 8¢/kWh | `diversified-enterprises.ts#ENERGY_CONTRACTED_FLOOR_SHARE:103`, `#ENERGY_GRID_EXPORT_SHARE:270`, `power-system.ts#POWER_BUY_CENTS_PER_KWH:38` |
| source-derived arithmetic: 7.5-year simple payback | `diversified-enterprises.ts#energyPaybackYears:364-367` |
| source-derived arithmetic: one-year cash negative on 1 acre | stage 05 arithmetic and stage 07 NAV buckets |
| source-verified: year stamp persists on site | `EnergySite.lastSettledYearIndex:224`, stamp `:831` |
| source-verified: invariants after every tick | `tick.ts#runTick:99-104` |
| committed-artifact: 365-day horizon | `lat.md/glossary.md:9`, `README.md:3-5` |

## Full implementation trace

Public tool/actions: `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`/`settle_power_export`, `get_enterprise_status`, `advance_one_day`/`end_phase`.
Schema/registration: all registered once in `diversificationToolEntries`/`operationsToolEntries`; generated closed schemas; dispatch validation broad for generated tools (F-01).
Availability: M/A/E mutations, `*` reads; horizon guard in `dispatcher.ts:1217-1234` prevents stepping past the final absolute day.
Handler → engine mutation: conversion posts capital + liability and creates site/structure; settlement posts contract cash and credits meter; export settlement posts export cash and zeroes the meter. No automatic annual call exists in Night.
Engine mutation: `lastSettledYearIndex`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`, `exportedKwh`, `exportCreditTotalCents` persist across ticks and year boundaries unless an outage resets them (F-02).
Scheduler/Night: `runTick` canonical order includes `climate`, `events`, `markets`, `finance`, `scoring`, `observation`; `runNightAutomations` advances outages and wear; no energy-specific Night settlement.
Observation/alert: status returns persisted fields; observation lacks settlement due day/floor/condition (F-09); `solarMjToday` is unadjusted (F-07).
Ledger/NAV/settlement: cash posted once per settlement path (except the unguarded grid-down case F-03); structure value + payable + cash drive NAV; power continuity bucket neutral with no producer.
Invariants: `assertStateInvariants` passes source-wise for legal states; meter fields are unchecked (F-10).

## Economic reconciliation (source-derived, not runtime)

Assumptions: 1 staged acre; full-year anchor 15.3 MJ/m²/day; condition 100; settlement at day 365; 8¢/kWh; no storm. Solar metered ≈ 14,900 kWh → 119,000¢; floor = 48,000¢ so metered controls; export ≈ 7,450 kWh → 59,600¢. Revenue ≈ 178,600¢ against 900,000¢ capital and a 90,000¢ decommission payable: first-year cash ≈ −721,400¢ and NAV delta ≈ −271,400¢ (540,000¢ structure + 178,600¢ cash − 900,000¢ capital − 90,000¢ payable). Simple payback = 900,000/120,000 = **7.5 years**, beyond the 365-day scored horizon. If settlement occurs on day 100, F-06 reduces solar revenue further. No single-seed run was executed, so this is arithmetic, not a measured profit.

Technical support: **Partially functional**. Economic viability: **Not profitable within one horizon** under the stated assumptions; not runtime-verified.
