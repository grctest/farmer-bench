# Verification - 53 solar / wind electricity farmer

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current**
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime behaviour: **not re-probed**. No harness, dispatcher probe, model provider or `lat` CLI was run.

## What was verified (source-verified)

- `convert_field_to_energy` registration, hand-written schema and handler: `src/farmbench/tools/registry/diversification.ts:191-258`.
- Conversion mutation, capital/liability postings, structure and energy-site records: `src/farmbench/engine/diversified-enterprises.ts:571-720`.
- Weather-driven metering: `src/farmbench/engine/diversified-enterprises.ts:111-120, 744-757, 804-839`; weather source `src/farmbench/engine/weather.ts:369-458, 1932-1990`.
- Export meter and export settlement: `src/farmbench/engine/power-system.ts:503-544, 575-719`.
- Tool price-arg rejection: `src/farmbench/tools/registry/diversification.ts:106-118`.
- Divestiture/decommission cash path: `src/farmbench/tools/registry/diversification.ts:699-771`.
- Scored/NAV treatment of structures and liabilities: `src/farmbench/engine/scoring.ts` (structures bucket), `src/farmbench/engine/observe-views.ts:1267-1278`.
- Design intent: `lat.md/enterprise-economics.md:59-71`, `lat.md/machinery-labor.md:111-119`.

## What could not be verified

- Actual cash trajectory across a full season (no harness run).
- Whether seed 42 produces a specific solar/wind total (no runtime probe); the metering formulas were read, not executed.

## Queries used

- `rg "settleEnergyContracts|convertFieldToEnergy|settleBiogasRevenue|applyDigestate|buildDigester|DIVERSIFIED_RESALE_SHARE" src/farmbench`
- `rg "settlePowerExport|creditPowerExportMeter|powerExportQuoteCents|powerAvailable|reportGridOutage|advancePowerNight" src/farmbench`
- `rg "decommission" src/farmbench`
- `rg "weatherForRunDay|dailyWeather\(" src/farmbench/engine/weather.ts`

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all findings and stage claims |
| committed-artifact | 0 |
| runtime-probed | 0 (not authorized) |
| historical | 0 |

## Arithmetic note (source-derived, not probed)

Solar per acre: ~14,900 kWh metered for a mean season, contracted half ~7,450 kWh at 8 c/kWh ~ 59,600 cents vs floor 24,000 cents. Wind per acre: ~18,400 x wind multiplier kWh, contracted half at 8 c/kWh ~ 73,500 x multiplier cents vs floor 32,000 cents. This shows the weather leg dominates the floor in a normal year, but the floor still guarantees cash at zero resource.

## Enhancement pass

Re-derived from current source; runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days would be the fixed setup if a probe were authorized).

What was re-verified:

- Conversion postings, structure/resale, energy-site record and decommission booking: `src/farmbench/engine/diversified-enterprises.ts:571-720`.
- Metered settlement arithmetic, floor share, export split and once-per-year guard: `src/farmbench/engine/diversified-enterprises.ts:766-924`.
- Tool entries, 365-day weather sum and status readout: `src/farmbench/tools/registry/diversification.ts:149-297, 423-560`.
- Disposal cash path and missing end-of-life settlement: `src/farmbench/tools/registry/diversification.ts:699-771`.
- Structure-sale occupancy gate: `src/farmbench/tools/registry/structures.ts:51-260`.
- Profit-opportunity advertising for energy settlement: `src/farmbench/engine/profit-opportunities.ts:350-355, 636-641`.
- Fallback argument key: `src/farmbench/tools/input-schema-fallbacks.ts:97`.

What could not be verified:

- Actual cash trajectory or a specific seed-42 solar/wind total (no harness run).
- Whether `sell_structure` on an energy structure is reachable in a live session beyond the source path (no dispatcher probe); the source path has no occupancy check for energy sites.

Queries used (tool-level grep, not `rg` shell commands): `ENERGY_SETTLEMENT_DAYS|ENERGY_CONTRACTED_FLOOR_SHARE|ENERGY_GRID_EXPORT_SHARE|ENERGY_ECONOMICS|DIVERSIFIED_DECOMMISSION_SHARE|DIVERSIFIED_RESALE_SHARE`; `settleEnergyContracts|settleBiogasRevenue|creditPowerExportMeter|creditStandalonePowerSurplus|settlePowerExport|powerExportQuoteCents`; `convert_field_to_energy`; `decommission`; `settle_energy_contracts|settle_biogas_revenue`; `sell_structure`; `resaleValueCents`; `function structureInUse`; `ecosystemStackingConflict`.

Evidence-class summary for this pass:

| Class | Count |
| --- | --- |
| source-verified | all re-checked findings and the new finding |
| committed-artifact | 0 |
| runtime-probed | 0 (not authorized) |
| historical | 0 |
