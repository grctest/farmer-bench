# Prompt: solar array (FarmBench individual-entity audit)

Audit of the single `solar` energy site: conversion of a field into a metered
site, generation from daily solar radiation and climate regime, the 40%
contracted floor and 8¢/kWh settlement, the 50% grid-export share, decommission
liability, NAV, observation and durability across a year.

Source re-derivation date: **2026-12-29**. Prompt document:
`prompts/plan-prompt/energy-01-solar-array.md`.

## Recorded run parameters

No runtime probe was executed. These are the fixed parameters this audit would
use (and which every source-derived example below assumes):

| Parameter | Value |
|---|---|
| Seed | `solar-array-audit-2026` (fixed; not executed) |
| Ruleset | Standard systems (`createStandardSystems`, default realism ruleset, `enablePowerAvailabilityBucket` off) |
| Opening scenario | `buildStartingState(catalog)`: default farm, crop-free opening field selected for conversion |
| Horizon | Crop year 0, days 1–365 (second-year repeat = year 1, needs a 730-day horizon; not executed) |
| Reference acreage | 1 acre for arithmetic (12 kW, PR 0.8, 900,000¢ capital) |

## Overall verdict

**Partially functional** (source-verified; runtime not probed).

The complete solar-array loop is present and wired end to end at source:
`convert_field_to_energy` → metered generation by `solarMj` and
`energyCapacityFactor` → annual `settle_energy_contracts` (with the 40% floor
and catalog 8¢/kWh buy tariff) → 50% export meter credit → `sell_power_export` →
structure resale/decommission NAV → year-end Night auto-settlement → observation.
The prior Critical (SO-01, decommission discharge) and several prior Mediums
(occupied-field conversion, ownership-time proration, export meter settlement
prompt) are resolved in current source. Remaining open defects are Medium/Low
(see `findings-and-fixes.md`) and one Medium is a real recoverability gap
(`SO-04`, same-day retire → reconvert).

### Technical support (separate)

**Partially functional (source-verified).** All 10 stages have a real public
tool, handler, engine mutation, persisted state, invariant, observation or
settlement path. Three source-visible gaps remain: staged conversion blocks the
whole field (`SO-03`), same-day retire → reconvert is refused (`SO-04`), and
energy-site observation is thin (`SO-06`). No fixed-seed dispatcher probe was
run, so no stage is claimed `runtime-probed`.

### Economic result (separate)

**Source-derived only; not probed and not a profitability claim.** At the Ames
anchor (mean 15.3 MJ/m²/day, 365 days) a 1-acre solar site meters
≈14,892 kWh/yr → 7,446 kWh export + 7,446 kWh contracted at 8¢/kWh
(≈119,136¢/yr), above the 24,000¢ contracted floor. Payback ≈ 7.55 years against
900,000¢/acre capital (catalog advisory 7.5 years). The advertised first-year
NAV delta of −330,000¢/acre is consistent with capital, 60% resale basis,
120,000¢ revenue and 10% decommission liability. Generic reference
profitability therefore does not overstate the entity: a solar array is a
multi-year, capital-heavy asset whose economics depend on the realized seed and
regime.

## Evidence classes used

- `source-verified` — derived from current `src/` and `lat.md/` in this pass.
- `committed-artifact` — prior audit IDs referenced only for continuity
  (SO-01, SO-02, EN-R1/EN-R2); not used to establish current status.
- `runtime-probed` — none; no fixed-seed dispatcher probe was authorized/run.
- `historical` — prior report contents; replaced by this pass.

## Report contents

- [verification.md](verification.md) — anchor, symbol, caller and doc verification
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [01-identity-economics.md](01-identity-economics.md) — technology, economics, meter profile, cap, status reads
- [02-field-conversion-structure.md](02-field-conversion-structure.md) — `convertFieldToEnergy`, capital/decommission, structure seam
- [03-generation-physics.md](03-generation-physics.md) — `energyKwhForDay`, `energyCapacityFactor`, integer meter, caller-proof
- [04-weather-dependence.md](04-weather-dependence.md) — `dailyWeather`, `AMES_ANCHOR`, `energySeasonSolarMjTotal`, regimes
- [05-contract-settlement.md](05-contract-settlement.md) — floor, tariff, once-per-year, `ALREADY_SETTLED`
- [06-export-meter-power.md](06-export-meter-power.md) — 50% export, meter credit, quote, settle, alias
- [07-nav-decommission-resale.md](07-nav-decommission-resale.md) — resale share, liability, `computeNav`, crop NAV removal
- [08-observation-alerts.md](08-observation-alerts.md) — `get_enterprise_status`, `get_power_status`, `buildObservation`, `solarMjToday`
- [09-failure-recovery.md](09-failure-recovery.md) — crop, cap, cash, duplicate, caller kWh, storm, enabling tool
- [10-profit-repeatability.md](10-profit-repeatability.md) — 365-day reconciliation and second-year durability

## Method

Every stage records the public tool/action, schema, registration and
availability predicate, handler, engine mutation, scheduler/Night caller,
persisted state and invariants, observation/alert, ledger/NAV settlement and the
exact source symbol, each with an evidence class. Reality was re-derived from
current source, starting at `TOOL_REGISTRY` and following `availableToolsForState`,
`validateToolArgs`/`normalizeToolArgKeys`, `invokeTool` and the engine callers;
no `agent-readiness*/`, `code-quality*/`, sales or environmental audit was used
for status.
