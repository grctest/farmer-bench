# Verification — Solar array (solar)

All checks below are **source-verified** direct reads of the current repository. No runtime probe was run, so no success path is claimed.

## Symbols verified present and wired

- `engine/diversified-enterprises.ts:77-105` ENERGY_TECHNOLOGIES [solar, wind], ENERGY_ECONOMICS solar 900,000/120,000, ENERGY_METER_PROFILES solar 12 kW/ac PR 0.8, private 8c/kWh, exported floor 0.4.
- `engine/diversified-enterprises.ts#energyKwhForDay:108-117` = capacityKw * PR * solarMj / 3.6; `#energyCapacityFactor:120-123` = clamp(condition/100,0,1); `#MAX_ENERGY_SITES:255` = 20; `#DIVERSIFIED_DECOMMISSION_SHARE:266` = 0.1; `#ENERGY_GRID_EXPORT_SHARE:280` = 0.5; `#ENERGY_SETTLEMENT_DAYS:277` = 365.
- `engine/diversified-enterprises.ts#convertFieldToEnergy:559-703` rejects FIELD_HAS_CROP, ALREADY_CONVERTED, RECORD_CAP_EXCEEDED, INSUFFICIENT_FUNDS and posts capital + decommission liability; creates structure with 0.6 resale basis.
- `engine/diversified-enterprises.ts#settleEnergyContracts:754-895` idempotent via `lastSettledYearIndex`, ALL already settled -> ALREADY_SETTLED, floor = annualRevenue * 0.4, revenue = max(floor, metered), export kWh = 0.5 * generated.
- `tools/registry/diversification.ts:53-67` regimeWeatherForDay uses `energyWeatherSeedForState` (state-only seed), `:211-239` settlement invoke ignores caller args and derives 365 days of solar/wind.
- `engine/weather.ts#applyClimateRegimeState:1522-1575` and `REGIME_SOLAR_WIND:1625-1638` solar multipliers drought 1.15 / wet 0.7 / heat 1.1 / cool 0.85; `calibrated-weather.ts#AMES_ANCHOR:28` solarMjPerM2PerDay 15.3.
- `engine/power-system.ts#POWER_BUY_CENTS_PER_KWH:51` = 8; `creditPowerExportMeter:369`, `powerExportQuoteCents:441`, `settlePowerExport:464`.
- `engine/scoring.ts#structureNavBasisCents:296-298`, `#navCore:559-565`, `#uptimeConditionAdjustment:902-914`, `#computeNav:757-763`; `invariants-extra.ts#assertDiversifiedState:233-270` bounds meters and capital.
- `tools/registry/diversification.ts:488-614` get_enterprise_status and `:245-355` sell_power_export with lien gate and caller price/quantity ignored.

## Stale, absent or mis-cited symbols

- `ENERGY_CONTRACTED_FLOOR_SHARE` is exported, not private (SO-03).
- `solarMjToday` lives in observe-views.ts, not observe.ts (SO-03).
- `energyCapacityFactor` reaches automation uptime in scoring, not energy-site NAV (SO-02).

## Not verified

- No fixed-seed dispatcher run, no Night/tick execution, no live model provider.
- No claim that a ledger/NAV posting succeeds at runtime; only that callers and invariants exist in source.
- `lat check` was not used to validate this audit's claims; `lat.md/` was read but not modified.
