# Verification - 54 net-metering farmer

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current**
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime behaviour: **not re-probed**.

## What was verified (source-verified)

- Power tools: `src/farmbench/tools/registry/operations.ts:637-892` (`buy_automation`, `report_grid_outage`, `get_power_status`).
- Generator refuel: `src/farmbench/tools/registry/infrastructure.ts:699-769`.
- Availability consumers: `src/farmbench/engine/automation.ts`, `farm-security.ts`, `herd-work.ts`, `scoring.ts`, `diversified-enterprises.ts`.
- Outage and night mutation: `src/farmbench/engine/power-system.ts:227-306, 342-415`.
- Export meter and sale: `src/farmbench/engine/power-system.ts:503-544, 575-719`.
- Export tools and price rejection: `src/farmbench/tools/registry/diversification.ts:100-145, 299-322`.
- Electricity catalog row: `src/farmbench/catalog/data/products/utility.json:5-16`.
- Irrigation energy cost: `src/farmbench/engine/water-rights.ts:800-816, 1770-1806`.
- Design intent: `lat.md/machinery-labor.md:111-119`, `lat.md/land-water.md:27-33`.

## What could not be verified

- Actual cash trajectory over a season (no harness run).
- Whether the 54 benchmark lens produces a scored outcome (no dispatcher probe).

## Queries used

- `rg "settlePowerExport|creditPowerExportMeter|powerExportQuoteCents|powerAvailable|reportGridOutage|advancePowerNight" src/farmbench`
- `rg "get_power_status|report_grid_outage|refuel_generator|buy_automation" src/farmbench/tools/registry`
- `rg "irrigationEnergyCostCents" src/farmbench`

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all findings and stage claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
