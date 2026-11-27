# Verification — solar array

## Scope and labels

Read directly: every non-test `lat.md/*.md` file, root `README.md` and `CHANGELOG.md`; current `src/farmbench` sources for every cited symbol. No `bun test`, full check chain, dispatcher probe or model provider was run. Evidence labels:

- **source-verified** — symbol, code path or arithmetic read from current `src/`.
- **committed-artifact** — dated repository/design artifact (`lat.md/*`, `README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`).
- **runtime-probed** — none in this pack; no runtime success claimed.
- **historical** — prior audit/report prose, used only for background, never for status.

## Symbol verification (grep)

Confirmed present in current source: `ENERGY_TECHNOLOGIES`, `ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES`, `MAX_ENERGY_SITES`, `convertFieldToEnergy`, `energyKwhForDay`, `energyCapacityFactor`, `energySeasonSolarMjTotal`, `settleEnergyContracts`, `DailyWeather`, `AMES_ANCHOR`, `CLEAR_SKY_SOLAR_MEAN_MJ` (private const), `solarMjToday` (observation field), `creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport`, `sell_power_export`, `settle_power_export`, `DIVERSIFIED_RESALE_SHARE`, `DIVERSIFIED_DECOMMISSION_SHARE`, `computeNav`, `computeDetailedNav`, `buildObservation`, `get_enterprise_status`, `get_power_status`, `assertStateInvariants`, `runTick`, `postLedgerEntry`, `ENERGY_GRID_EXPORT_SHARE`, `ENERGY_CONTRACTED_FLOOR_SHARE` (private), `ENERGY_REVENUE_CENTS_PER_KWH` (private), `POWER_BUY_CENTS_PER_KWH`, `POWER_EXPORT_CENTS_PER_KWH`.

Absent as a callable/caller in the energy path (recorded as findings, not dropped): `technology` argument in the provider schema (F-01); `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE` in the export path (F-04); a producer of `extendedSystems.power.availabilityFactor` outside the lens harness (source-verified neutral, not credited); a settlement-due-day field in `get_enterprise_status`/`buildObservation` (F-09).

## Cross-checks

- `TOOL_REGISTRY` asserts unique names and `providerVisibleTools` hides only placeholders (`tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`). No placeholder/shadow registration for energy tools.
- `validateToolArgs` uses `validationInputSchema` (broad for generated tools); `exportToolSchemas` uses the closed fallback schema — the divergence behind F-01.
- `invokeTool` validates shape/schema, applies content-addressed idempotency (`dispatcher.ts#idempotencyKey`), normalizes snake_case keys (`normalizeToolArgKeys`), then calls `tool.invoke` with state-derived args.
- `runTick` runs the canonical 16 systems and `assertStateInvariants`; `advancePowerNight` is reached through `automation.ts#runNightAutomations` from `scheduler/index.ts`, not directly from `runTick`.
- Storm outage: `events.ts` → `reportStormGridOutage` → `reportGridOutage` (F-02). Export sale: `diversification.ts` → `settlePowerExport` → `postLedgerEntry`.
- NAV: structure resale + cash + `accounts_payable` liability via `scoring.ts#collectRawSums` / `#outstandingObligationsCents`; `environmentalQualityBreakdown` power bucket reads `availabilityFactor` with a neutral default and no producer.

## Not established

No fixed-seed dispatcher run, no second-year observation, no proof that a native tool caller can reach conversion, and no proof that storm damage plus settlement preserves meter state. Economic figures in stage 10 are source-derived arithmetic under explicit assumptions, not measured results. `lat check` could not be run: the `lat` CLI is not installed in this environment; no `lat.md/` file was modified by this audit.
