# Verification — power export meter (`power_export_meter`)

## What was verified

Every material claim in this pack carries one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (checked-in doc/catalog statement), **runtime-probed** (executed run), or **historical** (an earlier audit prompt note/lead). This is a source-only audit: no `bun test`, no full check chain, no live model provider, and no fixed-seed dispatcher probe were run. Runtime behavior was **not re-probed**.

## Persona / evidence record

- **Ruleset:** `realism_v1` (`src/farmbench/engine/run-config.ts` L233).
- **Seed:** `power-export-audit-1` — **proposed and recorded, not executed** (no runtime probe was authorized).
- **Opening scenario:** farm with one converted solar/wind energy site, live grid, no pre-existing export meter balance.
- **Horizon:** 365 days (one crop year) for the primary loop; a second 365-day year for repeatability.
- **Evidence class of persona claims:** source-derived arithmetic only; no runtime success claimed.

## Source and corpus inspected

Design docs (non-test Markdown under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`), with focused reading of `enterprise-economics.md` (Diversified enterprises; 40% contracted floor; 8¢/kWh buy price), `land-water.md` (Farm utilities / power seam), `scoring.md` (NAV, opt-in power-availability producer), `machinery-labor.md` (export metering, canonical/alias tools), plus targeted checks of `weather.md`, `finance-night.md`, `environmental-systems.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md` and `tools.md`. Root `README.md` and `CHANGELOG.md` were checked for export-meter mentions. `lat.md/tests/unit.md` was seen only in search output and not used as status evidence. `plans/` and `deferred/` were not used to establish current status.

Pack-specific source inspected:

- `src/farmbench/engine/power-system.ts` — `POWER_EXPORT_CENTS_PER_KWH`, `POWER_BUY_CENTS_PER_KWH`, `PowerState`, `catalogPowerPrices`, `PowerState` helpers, `powerAvailable`, `reportGridOutage`, `advancePowerNight`, `stormOutageDays`, `reportStormGridOutage`, `creditPowerExportMeter`, `standalonePowerSurplusKwh`, `creditStandalonePowerSurplus`, `powerExportQuoteCents`, `powerExportSettlementOnceKey`, `settlePowerExport`, `powerLoadSheddingPolicy`, `lowGeneratorReserveAlert`, `applyPowerAvailabilityBucket`, `derivePowerAvailabilityFactor`.
- `src/farmbench/engine/diversified-enterprises.ts` — `ENERGY_TECHNOLOGIES`, `ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES`, `ENERGY_CONTRACTED_FLOOR_SHARE`, `ENERGY_SETTLEMENT_DAYS`, `ENERGY_GRID_EXPORT_SHARE`, `energyKwhForDay`, `energySeasonSolarMjTotal`, `energyWeatherSeedForState`, `energySettlementOnceKey`, `settleEnergyContracts`, `energyPaybackYears`.
- `src/farmbench/tools/registry/diversification.ts` — `powerExportLienBlock`, `settlePowerExportTool`, `diversificationToolEntries` (settings for `settle_energy_contracts`, `sell_power_export`, `settle_power_export`, `get_enterprise_status`).
- `src/farmbench/tools/registry/operations.ts` — `get_power_status`, `report_grid_outage` invocation.
- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY`, `TOOL_BY_NAME`, `providerVisibleTools`, `findTool`, `resolveToolName`, `availableToolsForState`, `exportToolSchemas`, `validationSchemaFor`, `fallbackInputSchema`, `VALIDATION_ARG_KEYS`.
- `src/farmbench/tools/registry-types.ts` — `normalizeToolArgKeys`, `numberArg`.
- `src/farmbench/tools/input-schema-fallbacks.ts` — `AUDITED_TOOL_ARG_KEYS`, `ECHOED_SOURCE_ARG_KEYS`, `fallbackArgKeysFor`, `handlerArgSurfaceFor`, `REJECTED_PRICE_ARG_KEYS`.
- `src/farmbench/runner/tool-validation.ts` — `validateToolArgs`, `unsupportedToolArgs`, echoed/unsupported policy.
- `src/farmbench/runner/dispatcher.ts` — `invokeTool`, `invokeToolCore` phase gate, boundary validation, idempotency.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/clock.ts#advancePhase`, `src/farmbench/core/calendar.ts`.
- `src/farmbench/engine/ledger.ts` helpers via callers, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/profit-opportunities.ts`, `src/farmbench/engine/automation.ts#runAutomationNight`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/tools/tool-codes.ts`, `src/farmbench/core/errors.ts`.
- Historical lead only: the prior report in this folder (`README.md`, `findings-and-fixes.md`, `verification.md`) and companion audit READMEs found by search. These cannot establish current status.

## Probes

None. No fixed-seed dispatcher probe was authorized; runtime behavior was not re-probed. Committed artifacts (docs, reference manifests) are dated evidence, not proof that today's source behaves identically.

## Limits

- Source inspection proves registration, wiring, arithmetic and persistence fields; it cannot prove a seeded dispatcher path succeeds or that a season is profitable.
- Economic conclusions are arithmetic on published constants (`0.5`, `8¢/kWh`, `0.4` floor, 365-day horizon), not a profitable seed.
- All "resolved since prior audit" statements are re-derived from current source, not inherited from prior reports.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries and schema/validation paths, handlers, engine mutations, constants, gates, ledger/NAV reads, invariants, observation surfaces |
| committed-artifact | `lat.md` intent statements (enterprise-economics, land-water, scoring, machinery-labor) and catalog-backed defaults |
| runtime-probed | nothing in this pack |
| historical | prior finding IDs (PE-NAV-RECEIVABLE, PE-NO-SETTLEMENT-DEADLINE, F-PE-02, MEX-02/04/06) treated as leads only |

## Non-finding drift observations (no severity, not open defects)

1. **Status enabling-tool is static.** `get_power_status` and `slices.energyExport` always name `settle_power_export`; the state-aware next tool is supplied by handler refusals and `visibleProfitOpportunities`. This is consistent with the prompt's F-PE-02 resolution and is not re-reported as open.
2. **Export tariff vs buy tariff wording.** `powerExportQuoteCents` uses `exportCentsPerKwh` (default 8) while the prompt phrase says "8¢/kWh buy tariff"; both constants are 8 and no tool caller passes a catalog, so they are currently equivalent. Watch if catalog buy/export prices ever diverge.
3. **`get_enterprise_status` exposes the site share and settled kWh, not the live `exportMeterKwh` balance** — `get_power_status` and the observation slice are the authoritative meter reads. Minor surface asymmetry, no functional loss.

Back to the [pack index](README.md).
