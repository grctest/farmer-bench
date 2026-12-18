# Verification — solar array (`solar`)

## Evidence classes used

| Class | Used here? | What it covers |
|---|---|---|
| **source-verified** | Yes | All current-code findings and stage traces, derived by direct reads of the files listed below. |
| **committed-artifact** | No | No golden/reference artifact was consulted to establish current status. |
| **runtime-probed** | No | No fixed-seed dispatcher probe, no `bun test`, no CI, no live model provider — explicitly skipped by operator instruction. |
| **historical** | Yes, leads only | The prior report in this folder and the prompt's "Current implementation notes" were read as leads; every finding was re-derived from current source. |

## Declared parameters (source-derived arithmetic only)

Seed `'3'`, ruleset `realism_v1`, opening scenario = standard opening farm with an empty field, no energy sites, sufficient cash for a 1-acre conversion and no pledge on the field or `power_export`, horizon = 365 days / 4 phases / 1,460 ticks, settlement due day 365. These are **not** a runtime probe; they frame arithmetic and gate reasoning only.

## Design documents read in full

`lat.md/enterprise-economics.md`, `lat.md/weather.md`, `lat.md/land-water.md`, `lat.md/scoring.md`, `lat.md/finance-night.md`, `lat.md/environmental-systems.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, root `README.md`, root `CHANGELOG.md`.

A keyword survey across the remaining non-test `lat.md/*.md` files found no contradictory energy statements; additional confirmations were noted in `lat.md/machinery-labor.md` (canonical/alias export tools, hand-written `technology` schema, `ENERGY_SETTLEMENT_DAYS` horizon with regime-adjusted weather in status), `lat.md/invariants.md` (`assertDiversifiedState` bounds energy-site meter stamps) and `lat.md/crops.md` / `lat.md/tests/unit.md` (solar-day parity and once-per-site-year settlement intent). `lat.md/tests/**` and `lat.md/.cache/**` were excluded, and `plans/`/`deferred/` were not used to establish status.

## Source files inspected (direct reads / symbol greps)

- `src/farmbench/engine/diversified-enterprises.ts` — all energy constants, `EnergySite`, `energyKwhForDay`, `energyCapacityFactor`, `energyWeatherSeedForState`, `convertFieldToEnergy`, `fallbackClearSkySolarMj`, `energySeasonSolarMjTotal`, `settleEnergyContracts`, `energySettlementOnceKey`, lifecycle once keys, `retireDiversifiedEnterprise`, `energyPaybackYears`, `energyNavDeltaCentsPerAcre`, `diversifiedDisposalProceedsCents`.
- `src/farmbench/engine/weather.ts` — `dailyWeather`, clear-sky curve and `CLEAR_SKY_SOLAR_MEAN_MJ`, `applyClimateRegime` / `applyClimateRegimeState`, `REGIME_SOLAR_WIND`, `weatherForRunDay`, `weatherForStateRead`, `resolveWeatherForDay`.
- `src/farmbench/engine/calibrated-weather.ts` — `AMES_ANCHOR.solarMjPerM2PerDay = 15.3`.
- `src/farmbench/engine/power-system.ts` — `POWER_BUY_CENTS_PER_KWH`, `POWER_EXPORT_CENTS_PER_KWH`, `catalogPowerPrices`, `GENERATOR_REGISTRATION_KW/FUEL_L`, `applyPowerAvailabilityBucket`, `creditPowerExportMeter`, `powerExportQuoteCents`, `powerExportSettlementOnceKey`, `settlePowerExport`, `creditStandalonePowerSurplus`.
- `src/farmbench/tools/registry/diversification.ts` — all diversification tool entries, `powerExportLienBlock`, `settlePowerExportTool`, `regimeWeatherForDay`, `get_enterprise_status` energy projections, `retire_enterprise`.
- `src/farmbench/tools/registry/operations.ts` — `get_power_status` (export quote, grid share, due day, enabling tool).
- `src/farmbench/tools/registry.ts` — `TOOL_BY_NAME` duplicate guard, `providerVisibleTools`, `isAgentAdmitted`, `availableToolsForState`, `findTool`.
- `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/runner/tool-validation.ts` — schema fallback keys, ignored-argument policy.
- `src/farmbench/tools/tool-codes.ts` — registration of every emitted energy rejection code.
- `src/farmbench/engine/state/field-state.ts`, `src/farmbench/engine/agronomy.ts` — field seams and crop-skip predicates.
- `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/engine/events.ts` — storm damage path to structure condition.
- `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts` — NAV, once-key posting, tick invariants, cap/meter validation.
- `src/farmbench/engine/observe-views.ts` (`solarMjToday`), `src/farmbench/engine/observe-alerts.ts` (`namedDeadlines`, `enterpriseAlerts`, `domainObservationAlerts`), `src/farmbench/engine/profit-opportunities.ts` (energy levers).

## Checks actually performed (static)

- Registry exposure: each energy tool name appears exactly once in `diversification.ts`; `settle_power_export` is a registered alias of `sell_power_export` by design; no energy tool is marked `placeholder`/`agentSafe: false`.
- Schema parity: `convert_field_to_energy` and `retire_enterprise` carry hand-written closed schemas with `technology` / `target` aliases; `get_enterprise_status` and `get_power_status` are phase `'*'` reads; generated energy tools use the fallback key set without caller-price keys.
- Reachability: energy tools declare phase `M/A/E` with no `available`/`prerequisite` predicate, so no hidden domain/cash/certification state gates their availability; engine-side gates (day, cap, cash, crop, grid, lien, once key) then apply inside the handler.
- Caller-proofing: `settleEnergyContracts` accepts weather totals only from the tool layer's state-derived `regimeWeatherForDay`; `settlePowerExportTool` calls `settlePowerExport(state, state.clock)` with no `prices` and echoes `priceCents`/`tariffCentsPerKwh`/`exportKwh` in `ignoredArgs`; `get_power_status.generatedKwh` feeds only the advisory `standalonePowerSurplusKwh` view.
- Determinism and integer math: `energyKwhForDay` divides by 3.6 and generation is `Math.round`ed before settlement; revenue/credit cents are `Math.round`ed.
- Settlement/export once keys: `energy-settlement:<asset-key>:<year>` and `power-export-settlement:<year>:<creditSequence>`, enforced by `postLedgerEntry`/`hasLedgerOnceKey`.
- Persistence: `lastSettledYearIndex`, `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`, `exportMeterKwh`, `exportCreditSequence` and `lastExportSequence` are written into state by the handlers; `runTick` re-runs `assertStateInvariants` each tick; `assertDiversifiedState` bounds the site set and meter stamps.
- Rejection codes emitted by the energy handlers (`FIELD_HAS_CROP`, `ALREADY_CONVERTED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `NO_ENERGY_SITES`, `NOT_DUE`, `ALREADY_SETTLED`, `NO_POWER_EXPORT`, `GRID_DOWN`, `SALE_REQUIRES_LIEN_RELEASE`, `NOT_FOUND`) are all present in `tool-codes.ts`; their `enablingTool` hints (`terminate_crop`, `borrow_operating_line`, `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`, `get_power_status`, `release_lien`, `retire_enterprise`, `get_fields`, `buy_livestock`) are all registered tool names.

## Source-derived arithmetic (not runtime-probed)

For one acre at the declared parameters: 12 kW × 0.8 PR × 15.3 MJ × 365 / 3.6 ≈ 14,892 kWh; export share 0.5 → 7,446 kWh × 8¢ = 59,568¢; contracted share 0.5 → 7,446 kWh × 8¢ = 59,568¢ (contracted floor = 120,000 × 0.4 × 0.5 = 24,000¢, non-binding at full generation); total ≈ 119,136¢/yr. One-season NAV delta = 540,000 (resale 60%) + 120,000 (catalog revenue) − 900,000 (capital) − 90,000 (decommission 10%) = −330,000¢/acre. Payback ≈ 7.6 years on capital (≈8.3 including decommission). These are arithmetic consequences of published constants, not observed run results.

## Limits and what was not verified

- No runtime behaviour was re-probed: no dispatcher call, no 365-day replay, no second-year settlement, no storm-seeded run, no invariant assertion at runtime.
- Dispatcher normalization/validation (`validateToolArgs`, `normalizeToolArgKeys`, `invokeToolCore`) was mapped from source but not exercised.
- Whether the default opening cash actually affords a given conversion, and whether a specific seed's regime makes a given floor bind, require a runtime probe; they are not claimed.
- `creditStandalonePowerSurplus` has no production caller (source-verified) and remains advisory-only, consistent with the design docs.
- The prior report's findings were treated strictly as historical leads; each was re-derived from current source, and the resolved items are listed in `findings-and-fixes.md#Resolved-since-prior-audit`.
