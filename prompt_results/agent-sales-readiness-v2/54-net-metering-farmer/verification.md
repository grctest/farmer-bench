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

## Enhancement pass

Re-derived from current source; runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days would be the fixed setup if a probe were authorized).

What was re-verified:

- `powerAvailable`, outage reporting and night advance: `src/farmbench/engine/power-system.ts:130-224, 227-415`.
- Export meter credit, quote and settlement: `src/farmbench/engine/power-system.ts:503-544, 566-719`.
- Export tools, alias and caller-price rejection: `src/farmbench/tools/registry/diversification.ts:98-145, 299-322`.
- Power tools and status readout: `src/farmbench/tools/registry/operations.ts:780-893`.
- Electricity catalog row: `src/farmbench/catalog/data/products/utility.json`.
- Electricity price constants: `src/farmbench/engine/water-rights.ts:88`; `src/farmbench/engine/power-system.ts:51-82`.
- Benchmark lens mapping: `src/farmbench/runner/lifecycle-drivers-environmental.ts:609-646, 1468-1478`.

What could not be verified:

- Actual cash trajectory over a season (no harness run).
- Whether the 54 benchmark lens produces a scored outcome (no dispatcher probe).
- Whether a live session can reach the `standaloneSurplus` path with a nonzero `generatedKwh` and observe the advertised tool failing (no dispatcher probe); the source reading is that `creditStandalonePowerSurplus` has no caller.

Queries used (tool-level grep, not `rg` shell commands): `54-net-metering-farmer|net-metering`; `53-solar-wind|55-biogas|56-ecosystem-credit`; `settleEnergyContracts|settleBiogasRevenue|creditPowerExportMeter|creditStandalonePowerSurplus|settlePowerExport|powerExportQuoteCents`; `convert_field_to_energy`.

Evidence-class summary for this pass:

| Class | Count |
| --- | --- |
| source-verified | all re-checked findings |
| committed-artifact | 0 |
| runtime-probed | 0 (not authorized) |
| historical | 0 |
