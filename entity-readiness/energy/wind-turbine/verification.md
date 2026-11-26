# Verification — wind turbine site

## Scope and labels

Directly read: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`, and current `src/farmbench` sources. No `bun test`, full check chain, dispatcher probe or model provider. **source-verified** = read from current source; **committed-artifact** = dated repo artifact; **runtime-probed** = none; **historical** = prior audit prose only.

## Symbol verification (grep)

Present: `ENERGY_TECHNOLOGIES`, `ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES`, `MAX_ENERGY_SITES`, `convertFieldToEnergy`, `energyKwhForDay` (solar helper only), `energyCapacityFactor`, `energySeasonSolarMjTotal`, `settleEnergyContracts`, `windResourceMultiplier`, `windSeasonMeanMs`, `ENERGY_WIND_REFERENCE_MS`, `DailyWeather`, `AMES_ANCHOR`, `REGIME_SOLAR_WIND`, `solarMjToday`, `creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport`, `sell_power_export`, `settle_power_export`, `buildDigester` (separate seam), `computeNav`, `computeDetailedNav`, `assertStateInvariants`, `runTick`, `postLedgerEntry`.

Absent or unwired in the wind path (recorded as findings): `technology` in provider schema (F-01); `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE` in export handlers (F-04); settlement due day and floor/condition in status/observation (F-09); `availabilityFactor` producer in production code (verified neutral bucket); any `8760`-hour helper shared with solar (F-06).

## Cross-checks

- `tools/registry.ts#TOOL_REGISTRY` / `#TOOL_BY_NAME` assert unique names; no placeholder for energy tools.
- `exportToolSchemas` uses the closed fallback schema while `validateToolArgs` uses the broad per-domain schema — source of F-01.
- `invokeTool` validates, applies content-addressed idempotency, normalizes aliases and calls the handler; wind settlement passes no caller kWh or price.
- Wind generation branch: `diversified-enterprises.ts#settleEnergyContracts:769-772` — `capacityKw × performanceRatio × 8760 × windMultiplier × conditionFactor`; `energyKwhForDay` is *not* called for wind (explicitly verified).
- `weather.ts#REGIME_SOLAR_WIND` gives drought 1.05, wet 1.2, heat 0.9, cool 1.15; settlement reads these via `weatherForRunDay`, observation does not (F-07).
- `events.ts` storm outage → `reportGridOutage` (F-02); export settlement has no grid gate (F-03).
- NAV: structure resale at 60% of capital + cash − `accounts_payable` decommission liability; power continuity bucket neutral without producer.

## Not established

No fixed-seed run, no second-year proof, no native-tool conversion proof, no runtime measurement of wind multipliers, and no evidence that a storm plus settlement preserves meter state. Economics in stage 10 are explicit source-derived arithmetic. `lat check` could not be run: the `lat` CLI is not installed in this environment; no `lat.md/` file was modified by this audit.
