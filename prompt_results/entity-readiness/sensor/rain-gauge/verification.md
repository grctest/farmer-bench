# Verification record: rain gauge

## Method and evidence frame

- Source-first static audit of the **current** codebase. No `bun test`, no full check chain, no live model provider. No subagents.
- **No fixed-seed dispatcher probe was performed; runtime behavior was not re-probed.** Operator authorization for a probe was not present.
- Frame chosen and recorded (not executed): seed `rain-gauge-audit-2026`, `standard` ruleset, canonical default opening (`src/farmbench/engine/state/opening-scenarios.ts` `seed: ''`), 365-day / 1,460-tick horizon. No claim relies on seed-1 or generic reference profitability.
- Label convention: **source-verified** = read directly from current source; **committed-artifact** = dated repo artifact used only as a lead; **runtime-probed** = none in this audit; **historical** = prior-report text.

## Required docs read (source-first)

`lat.md/` non-test Markdown (focus: `land-water.md`, `information-programs.md#Sensors and subscriptions`, `catalog-domains.md#Water, sensors, and contracts`, `precision-agronomy.md#Variable rate`; implementation map `tool-catalog.md`, `tool-plumbing.md`, `tools.md`), plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` excluded; `plans/` and `deferred/` not used to establish status.

## Source files and symbols inspected

| File | Symbols / lines | Purpose |
|---|---|---|
| `src/farmbench/engine/info-sensors.ts` | `SENSOR_CATALOG:34-95` (`rain_gauge:35-46`), `publishedSensorNoiseMultiplier:101`, `sensorCatalogExpiry:115`, `sensorDefinition:126`, `sensorAppliesToField:135`, `createInstalledSensor:147`, `activeSensors:174`, `duplicateActiveSensor:189`, `sensorNoiseMultiplier:203`, `sensorKindsForFocus:223`, `scoutingSensorMultiplier:237`, `weatherSensorMultiplier:252`, `marketSensorMultiplier:260`, `sensorResidualCents:272` | Catalog, install, bands, scope, residual |
| `src/farmbench/tools/registry/info-economy.ts` | `MAX_SENSORS:110`, `buy_sensor:272-426`, `get_sensors:427-465`, `scout_field_visit:625-787`, `get_scouting_history:789`, `run_strip_trial:863-1057` | Public actions, guards, inline focus map |
| `src/farmbench/tools/registry/info-records.ts` | `toSensorState:28-55` | Installed → public mirror (`soil_moisture` alias) |
| `src/farmbench/tools/registry/info-common.ts` | `addOwnerHours:39`, `payCash:55-82` | Ledger posting and owner hours |
| `src/farmbench/tools/registry/info-advice.ts` | `:545-564`, `:774-786` | Weather/market sensor multipliers |
| `src/farmbench/tools/registry/info-value.ts` | `:138`, `:174-179` | Sensor pricing readout |
| `src/farmbench/tools/registry/field-work.ts` | `:841-887` | Pest epidemiology band consumer |
| `src/farmbench/tools/registry/crop-animal-expansion.ts` | `schedule_irrigation:295-339` | Irrigation decision consumer |
| `src/farmbench/engine/sensor-irrigation.ts` | `advanceSensorDriftNight:101-155`, `sensorExpired:177`, `moistureNoiseMultiplier:189-236`, `sensorIrrigationAdvice:239-268`, `recalibrateSensor:326-...` | RG-01 remediation, drift, advice |
| `src/farmbench/engine/machinery-system.ts` | `:682` | Live Night caller of drift accrual |
| `src/farmbench/engine/scoring.ts` | `sensorCapitalCents:361-381`, `:137`, `:198`, `:1067`, `:1099` | NAV residual and basis weights |
| `src/farmbench/engine/observe.ts` | `ADVISORY_PROJECTION_BASIS:889`, `:4124` | Advisory labelling |
| `src/farmbench/engine/observe-alerts.ts` | `fieldDecisionProjection:3427` | Field decision projection (no sensor alert) |
| `src/farmbench/engine/automation-assets.ts` | `sellAutomationAsset:552-619` | Changed file checked; automation only, not a sensor outlet |
| `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` | `assertSensors:85-109`, `assertInfoNetworkExtendedState:583-617` | Invariant coverage |
| `src/farmbench/tools/registry.ts` | `orderedTools:133-213`, `TOOL_REGISTRY:844-905`, `TOOL_BY_NAME:908-917`, `isAgentAdmitted:962`, `providerVisibleTools:968`, `availableToolsForState:1054-1088`, `exportToolSchemas:1157`, `VALIDATION_ARG_KEYS:638-653` | Registration, visibility, availability, schema |
| `src/farmbench/tools/registry-types.ts` | `TOOL_ARG_ALIASES:251-279`, `normalizeToolArgKeys:354` | Alias mirror |
| `src/farmbench/runner/tool-validation.ts` | `unsupportedToolArgs:134-160`, `validateToolArgs:252-327` | Boundary validation |
| `src/farmbench/runner/dispatcher.ts` | `invokeToolCore:1345-1381` | Guard order and idempotency context |
| `src/farmbench/tools/input-schema-fallbacks.json` / `.ts` | `buy_sensor`, `get_sensors` keys; `ALL_TOOL_ARG_KEYS:1168` | Provider schema surface |
| `src/farmbench/catalog/data/sensors/sensors.json`, `catalog/sensors.ts#loadSensorCatalog`, `public/catalog.ts:133` | Public sensor catalog | Second-catalog comparison |
| `src/farmbench/engine/state/opening-scenarios.ts` | `:25-48` | Default opening identity |

## Evidence classification of conclusions

| Conclusion | Class |
|---|---|
| Catalog row, price, field scope, 0.72 band, install/binding, guards, NAV residual, live consumers | **source-verified** |
| Prior RG-01..RG-10 titles and the thin prior report's F-01 | **historical** (lead only) |
| `core_plans/_work/findings_index.jsonl` and the Playwright spec's finding commentary | **committed-artifact** (dated lead only) |
| Any 365-day terminal NAV, cash delta, repeatability at runtime, or "runs succeed" claim | **runtime-probed: none** — not claimed |

## Limits

- No runtime probe, so no dispatcher path is proven to succeed; source-only findings establish defects/impossibilities, not runtime success.
- Economic viability is explicitly unestablished (F-07).
- The `sensorKindsForFocus('moisture')` divergence is latent: its only live caller passes `'pest'`; the observable paid moisture scouting path already excludes the gauge. This affects severity (Medium, not High).
- `sellAutomationAsset` is an automation-asset residual path, not a sensor sale outlet; no sensor sale outlet exists, so NAV is the single valuation path.
