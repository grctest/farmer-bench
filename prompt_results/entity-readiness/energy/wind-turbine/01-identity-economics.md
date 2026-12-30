# 01 — Identity and economics

## Stage verdict

**Fully functional** (source-verified). The `wind` technology is catalog-backed,
is one bounded record family capped at 20, and is exposed with state-derived
values by `get_enterprise_status` and `get_power_status`. The published
economics are not metered-accurate — that is reported as EN-WIN-05 in the
economics/observation stages.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `wind` is a supported technology | `src/farmbench/engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES` (`['solar','wind']`) | source-verified |
| Capital 1,400,000¢/acre | `ENERGY_ECONOMICS.wind.capitalCentsPerAcre` | source-verified |
| Published revenue 160,000¢/acre | `ENERGY_ECONOMICS.wind.annualRevenueCentsPerAcre` | source-verified |
| Meter 6 kW/acre, PR 0.35 | `ENERGY_METER_PROFILES.wind.capacityKwPerAcre` / `.performanceRatio` | source-verified |
| Record cap 20 | `MAX_ENERGY_SITES = 20`, enforced in `convertFieldToEnergy` | source-verified |
| Two public readouts | registry orders 136 (`get_enterprise_status`) and 136.2 (`get_power_status` in `operations.ts`) | source-verified |
| State-derived values | `energySiteStatus` reads live site + structure + meter; `get_power_status` reads `powerExportQuoteCents` | source-verified |
| Single registration | `findTool` count = 1 for both readouts (local import check) | source-verified |

## Trace

1. **Schema / registry.** `get_enterprise_status` (diversification registry order
   136, phase `*`) and `get_power_status` (operations registry ~order 100,
   phase `*`) each have exactly one provider-visible entry.
2. **Availability.** Both are always listed for an admitted session; no
   dormant domain prerequisite gates them.
3. **Handler.** `get_enterprise_status` projects `energySiteStatus` for every
   site, including:
   `technology`, `condition`, `capacityKw` (site value or acres ×
   `ENERGY_METER_PROFILES[...].capacityKwPerAcre`), `performanceRatio`,
   `conditionFactor` via `energyCapacityFactor(condition)`,
   `contractedFloorShare 0.4`, `gridExportShare 0.5`, `settlementDueDay 365`,
   `lastSettledYearIndex`, `lastSettledSolarMjTotal`,
   `lastSettledWindMultiplier`, `energyWindReferenceMs`,
   `decommissionLiabilityCents`, `enablingTool: 'settle_energy_contracts'`.
4. **Published quote.** `energyEconomics.wind` returns `capitalCentsPerAcre`,
   `annualRevenueCentsPerAcre`, `paybackYears` and `navDeltaCentsPerAcre`. The
   payback uses the advisory annual revenue when no site exists; once a site
   exists it recomputes from metered kWh (`energyPaybackYears`).
5. **Persistence.** Site `capacityKw`, `performanceRatio`, `acres`, `capitalCents`,
   `installedYearIndex/Day`, `decommissionLiabilityCents` and the last-settled
   stamps are plain `EnergySite` fields in `extendedSystems.diversified`, so they
   survive the tick snapshot unchanged.

## Gaps

- None at the identity/exposure layer.
- The advisory `annualRevenueCentsPerAcre` and `navDeltaCentsPerAcre` are not
  derived from the wind physics; see EN-WIN-05.
