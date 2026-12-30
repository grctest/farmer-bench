# 03 — Generation physics

## Scope

Verify `energyKwhForDay = capacityKw × performanceRatio × solarMj / 3.6`
(12 kW/acre × 0.8 × solarMj / 3.6) and
`energyCapacityFactor = clamp(condition/100, 0, 1)` reach a persisted meter, that
integer kWh and cents are used, and that a caller cannot supply a kWh value at
settlement.

## Public surface

| Tool / action | Domain | Phase | Schema | Registration | Availability |
|---|---|---|---|---|---|
| `settle_energy_contracts` | markets | M/A/E | generated; handler reads **no** arguments (`invoke: (state) => …`) | `diversification.ts:289` (order 132) | always on |
| `get_enterprise_status` | markets | `*` | generated; reads state only | `diversification.ts:460` | always on |

## Complete trace

| Link | Symbol / location | Evidence |
|---|---|---|
| Physics helper | `energyKwhForDay(solarMj, capacityKw, performanceRatio)` returns `(capacityKw × performanceRatio × solarMj) / 3.6`; non-finite/negative inputs return 0 (`diversified-enterprises.ts:124-134`) | source-verified |
| Condition factor | `energyCapacityFactor(condition)` returns `clamp(condition/100, 0, 1)`, non-finite → 0 (`:136-140`) | source-verified |
| Closing of the factor | In `settleEnergyContracts`: `conditionFactor = energyCapacityFactor(structure?.condition ?? 100)` (`:1141`) | source-verified |
| Metering | `resourceKwh = energyKwhForDay(seasonSolarMj, capacityKw, performanceRatio) × operatingFraction` for solar (`:1151-1159`) | source-verified |
| Integer meter | `kwhGenerated = Math.round(resourceKwh × conditionFactor)` (`:1161`) | source-verified |
| Cap / PR defaults | site carries `capacityKw` and `performanceRatio` stamped at conversion; `settleEnergyContracts` falls back to `ENERGY_METER_PROFILES` when absent (`:1128-1140`) | source-verified |
| Persisted meter | site fields `lastSettledKwhGenerated`, `lastSettledConditionFactor`, `lastSettledSolarMjTotal` written into `energySites[]` (`:1240-1265`) | source-verified |
| Cents | revenue uses `catalogPowerPrices().buyCentsPerKwh` and `Math.round(contractedKwh × buy)` / `Math.round(...)` (`:1163-1180`) | source-verified |
| Caller-proof | `settle_energy_contracts` handler ignores its `args`; there is no `kwh`, `solarMjSeasonTotal` or price path into `settleEnergyContracts` from the tool layer | source-verified |
| Caller-proof (export) | `sell_power_export`/`settle_power_export` echo but ignore `priceCents`, `tariffCentsPerKwh`, `exportKwh` in `ignoredArgs` (`diversification.ts:133-140`) | source-verified |
| Invariant | `assertDiversifiedState` bounds `lastSettledKwhGenerated >= 0`, `lastSettledConditionFactor` in 0..1, `capacityKw` 0..10,000, `performanceRatio` 0..1 (`invariants-extra.ts:324-356`) | source-verified |
| Observation | `get_enterprise_status.energySiteStatus[]` exposes `conditionFactor` and `capacityKw`; `energyPaybackYears` re-derives from `lastSettledKwhGenerated` scaled by `currentFactor/settledFactor` (`:413-454`) | source-verified |
| Scheduler / Night | `settleEnergyAtYearEndNight` (`systems.ts:146`) calls the same engine with the same calculation | source-verified |
| Ledger / NAV | revenue posts cash/other_income per site-year (stage 05); condition also lowers structure resale (stage 07) | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `energyKwhForDay` implements the exact 12 kW × 0.8 × solarMj / 3.6 formula | source-verified | `diversified-enterprises.ts:124-134` |
| `energyCapacityFactor` clamps `condition/100` to 0..1 and reaches metering | source-verified | `:136-140`, `:1141` |
| Metered kWh is a rounded integer and persisted per site-year | source-verified | `:1161`, `:1240-1265` |
| Cents are rounded whole-cent amounts from catalog tariff | source-verified | `:1163-1180` |
| Caller cannot inject kWh/price into settlement | source-verified | `diversification.ts:289-334`, `:126-171` |
| Invariants bound meter values | source-verified | `invariants-extra.ts:324-356` |

## Outcome

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: **physics and metering present, integer, caller-proof**; no finding
  against this stage
