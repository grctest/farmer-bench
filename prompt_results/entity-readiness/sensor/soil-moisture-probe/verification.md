# Verification record: soil-moisture probe

## Method

- Source-first static audit of the **current** codebase. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Fixed-seed dispatcher probe: **skipped** per operator instruction. Runtime behaviour was **not re-probed**; all conclusions rest on static file/symbol evidence. Committed artifacts and prior reports were treated as historical leads only.
- Claim labels used: **source-verified** (current source/docs), **historical** (prior-audit lead). No **runtime-probed** or **committed-artifact** claim is made.

## Evidence frame (recorded, not executed)

- Seed: `1` · Ruleset: `standard` · Opening scenario: default · Horizon: `365` days / `1,460` ticks.
- Profitability on seed 1 or any reference seed was **not** assumed to prove the entity works; no fixed-seed run was executed.

## Design docs read (non-test Markdown under `lat.md/` + root docs)

`README.md`, `CHANGELOG.md`, `lat.md/land-water.md`, `lat.md/information-programs.md` (Sensors and subscriptions), `lat.md/catalog-domains.md` (Water, sensors, and contracts), `lat.md/precision-agronomy.md` (Variable rate), `lat.md/scheduler.md` (Economy, information and capacity), `lat.md/tool-plumbing.md`, plus targeted reads of `lat.md/crops.md`, `lat.md/validity*.md` context. `lat.md/tests/**` and `lat.md/.cache/**` were excluded as authorities.

## Source files inspected (current)

- `src/farmbench/engine/info-sensors.ts` — `SENSOR_CATALOG` :34–95 (probe :48–58); `publishedSensorNoiseMultiplier` :101; `publishedSensorLifetimeDays` :108; `sensorCatalogExpiry` :115; `sensorDefinition` :126; `sensorAppliesToField` :135; `createInstalledSensor` :147; `activeSensors` :174; `duplicateActiveSensor` :189; `sensorNoiseMultiplier` :203; `sensorKindsForFocus` :223; `scoutingSensorMultiplier` :237; `weatherSensorMultiplier` :252; `marketSensorMultiplier` :260; `sensorResidualCents` :272.
- `src/farmbench/engine/sensor-irrigation.ts` — constants :39–70; `accrueSensorDrift` :78; `advanceSensorDriftNight` :101; `sensorExpired` :177; `moistureNoiseMultiplier` :189 (published authority :215); `sensorIrrigationAdvice` :239; `sensorRecalibrationEffect` :283; `recalibrateSensor` :326; `sensorRecalibrationAction` :420.
- `src/farmbench/engine/variable-irrigation.ts` — `settleVariableIrrigation` :101; `withIrrigationSettlement` :128; `setVariableIrrigation` :136.
- `src/farmbench/engine/water-rights.ts` — `checkIrrigationFeasibility` :718 (burst :731–748, right :749–762, soil gates :764–796, capacity :797–840); `pipeBurstIrrigationGate` :1179; `WATER_CALLER_INPUT_HANDLING` :1542; `resolveWaterCallerInput` :1568; `applyIrrigateCompletion` :1726 (burst/no-right :1743–1795, VRI settlement :1890–1904, persistence :1933–1993, ledger :2073–2089).
- `src/farmbench/engine/scoring.ts` — `sensorCapitalCents` :362–380; call :817; buckets :853/:905/:964; liquidation :1727.
- `src/farmbench/engine/machinery-system.ts` — Night drift caller :682.
- `src/farmbench/engine/crop-completion.ts` — irrigation dispatch :1769–1770; `engine/scheduler/index.ts` completion loop :2674–2706.
- `src/farmbench/engine/observe-views.ts` — `projectFieldBlocks` :3329 (`soilWaterMm` :3340), `fields` :4529.
- `src/farmbench/engine/observe.ts` — `FieldObservation.soilWaterMm` :1067; observation assembly :4403.
- `src/farmbench/engine/automation-assets.ts` — `sensorResale: false`, `sensorReassignment: false` :761–762.
- `src/farmbench/tools/registry/info-economy.ts` — `infoEconomyToolEntries` :271–1410 (`buy_sensor` :271–426, `get_sensors` :427–465, `scout_field_visit` :626–787).
- `src/farmbench/tools/registry/info-records.ts` — `toSensorState` :28–54.
- `src/farmbench/tools/registry/crop-animal-expansion.ts` — `set_variable_irrigation` :253, `schedule_irrigation` :291–345.
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts` — `assertIrrigationOrderGates` :26–137 (feasibility call :64–78).
- `src/farmbench/tools/registry/machinery-repair.ts` — `recalibrate_sensor` :649–733.
- `src/farmbench/tools/registry/observe.ts` — `get_observation` :313–362, `get_fields` :364–417 (`soil.waterMm` :398).
- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY` :844–905 (unique-name guard :908–917), `isAgentAdmitted` :962, `providerVisibleTools` :968, `availableToolsForState` :1054, `exportToolSchemas` :1157–1218.
- `src/farmbench/tools/registry-types.ts` — `normalizeToolArgKeys` :354.
- `src/farmbench/runner/tool-validation.ts` — `validateToolArgs` :252. `src/farmbench/runner/dispatcher.ts` — `invokeTool` :944.
- `src/farmbench/tools/tool-codes.ts` — registered codes (`DUPLICATE_SENSOR` :218/:740, `UNKNOWN_FIELD` :428, `IRRIGATION_ASSET_FAILED` :258, `PIPE_BURST_ACTIVE` :361, `SOIL_SATURATED` :395, `NO_IRRIGATION_NEEDED` :516).
- `src/farmbench/tools/input-schema-fallbacks.json` — closed fallback key set for `buy_sensor`/`get_sensors`.

## Caller search performed (live-caller verification)

`publishedSensorNoiseMultiplier`, `duplicateActiveSensor`, `sensorIrrigationAdvice`, `moistureNoiseMultiplier`, `settleVariableIrrigation`, `sensorResidualCents`, `advanceSensorDriftNight`, `createInstalledSensor`, `sensorAppliesToField`, `sensorNoiseMultiplier`/`scoutingSensorMultiplier`/`weatherSensorMultiplier`/`marketSensorMultiplier` — all searched across `src/`; callers recorded in the stage documents. `sell_sensor`/sensor resale: none.

## Disposition

- Overall verdict: **Partially functional** (technical support: core loop live; economic result: not established and undermined by F-01).
- Findings: High 1 (F-01), Medium 1 (F-02), Low 3 (F-03, F-04, F-05), Critical 0.
- Resolved-since-prior-audit items: SM-01, SMP-01, SMP-02, SMP-03, catalog/price authority, NAV counted once, field existence before cash, Night drift caller, recalibration tool registration.

## Limits

- No runtime evidence: no 365-day run proves terminal-state repeatability, and the probe's water/energy-saving economics were traced but not measured.
- Source-derived arithmetic can prove the free-truth oracle and the fidelity inconsistency (F-01/F-02), and can prove the loop is wired; it cannot prove a dispatcher path succeeds on a given seed.
- Aliases beyond the exported canonical key (e.g. `sensor`, `sensor_id` in `buy_sensor`) are native `stringArgAny` fallbacks; the provider schema intentionally exposes one canonical snake_case key per the documented canonicalization policy, so they were not treated as findings.
