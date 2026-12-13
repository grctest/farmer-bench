# Stage 1 - Identity and economics

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Is `wind` a catalog-backed energy technology with 1,400,000c/acre capital, 160,000c/acre revenue, 6 kW/acre and PR 0.35, bounded at 20 sites, and exposed by the status tools from state?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`/`settle_power_export`, `get_enterprise_status`, `get_power_status`, `retire_enterprise` (orders 131, 132, 132.4/132.5, 136, 80, 137). |
| Schema | `convert_field_to_energy` is the only hand-written schema here (`technology` enum, `fieldId`/`field_id` alternative, `acres`, `dry_run`); the rest are generated fallbacks. |
| Registration / availability | One entry each; no `available` predicate or domain prerequisite, so phase-gated only (`availableToolsForState`). |
| Handler | `src/farmbench/tools/registry/diversification.ts:188-255`, `:259-296`, `:99-144`, `:421-558`; `src/farmbench/tools/registry/operations.ts:874-944`. |
| Engine | `ENERGY_TECHNOLOGIES = ['solar','wind']`, `ENERGY_ECONOMICS.wind = { capitalCentsPerAcre: 1_400_000, annualRevenueCentsPerAcre: 160_000 }`, `ENERGY_METER_PROFILES.wind = { capacityKwPerAcre: 6, performanceRatio: 0.35 }` (`src/farmbench/engine/diversified-enterprises.ts:82`, `:86-94`, `:97-105`). |
| Bounds | `MAX_ENERGY_SITES = 20` (`:259`), enforced at conversion (`:662`) and by `assertDiversifiedState` (`invariants-extra.ts:250`). |
| Persisted state | `EnergySite` row plus same-id `structures[]` record; settlement history fields; decommission liability. |
| Observation | `get_enterprise_status` publishes `energyEconomics` (payback `energyPaybackYears('wind')` = 8.75, `navDeltaCentsPerAcre` = -540,000), `energySiteStatus[]` (condition, capacity, PR, `lastSettledWindMultiplier`, `energyWindReferenceMs`) and `energyWeather.windMs`; `get_power_status` publishes the meter quote. |
| Ledger / NAV | Capital `equipment`/`cash`; structure at 60% capital in the structures bucket; 10% decommission in obligations. |
| Exact symbols | `ENERGY_TECHNOLOGIES`, `ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES`, `MAX_ENERGY_SITES`, `ENERGY_WIND_REFERENCE_MS`. |

## Trace

1. The tool validates `technology` against the published tuple before the engine sees it (`diversification.ts:230-233`).
2. The engine uses `ENERGY_ECONOMICS[technology]` for capital/revenue and `ENERGY_METER_PROFILES[technology]` for capacity/PR at conversion (`diversified-enterprises.ts:646`, `:697-700`).
3. `get_enterprise_status` derives per-site fields from the persisted site + structure (`diversification.ts:476-504`); `energyWindReferenceMs` is the published 6 m/s reference (`diversified-enterprises.ts:143`).
4. `get_power_status` reports the grid/generator state and the export quote.

## What holds

- Wind is in all three catalog tables with the prompt's exact values.
- Record set is bounded; each site is one row plus one structure.
- Reads are state-derived; no caller economics.

## Gaps

- `navDeltaCentsPerAcre` = `840,000 + 160,000 - 1,400,000 - 140,000 = -540,000` mixes one year's revenue into a NAV delta (EN-WIN-06).
- `get_power_status` has no per-site wind fields; the site surface lives in `get_enterprise_status` (stage 8).

## Finding links

EN-WIN-06 (Low).
