# Verification record: yield monitor

## Method and constraints

- Source-first static audit of the current codebase at `/workspace/farmer-bench`. No `bun test`, test harness, check chain, CI, or live model/provider call was run, per operator constraint.
- The optional fixed-seed public-dispatcher probe was **skipped** (no operator authorization). **Runtime behavior was not re-probed.** No claim in this folder is labelled `runtime-probed`.
- Prior audit files in this folder were read only as historical leads; current findings were re-derived from source before consulting them.
- Labels: **source-verified** for all current statements; **historical** only for prior-audit caveats; **committed-artifact** not used as proof; **runtime-probed** none.

## Evidence frame

- Fixed seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (four phases/day). Recorded for reproducibility of the persona only; not executed and not used to assert profitability or runtime success.

## Source files and symbols inspected

| File | Symbols / lines used |
|---|---|
| `src/farmbench/engine/info-sensors.ts` | `SENSOR_CATALOG` :34-95 (yield_monitor :60-70), `publishedSensorNoiseMultiplier` :101-105, `publishedSensorLifetimeDays` :108-112, `sensorDefinition` :126-132, `sensorAppliesToField` :135-144, `createInstalledSensor` :147-171, `activeSensors` :174-187, `duplicateActiveSensor` :189-200, `sensorNoiseMultiplier` :203-220, `sensorKindsForFocus` :222-234, `scoutingSensorMultiplier` :237-249, `weatherSensorMultiplier` :251-257, `marketSensorMultiplier` :259-265, `sensorResidualCents` :272-284 |
| `src/farmbench/engine/info-state.ts` | `SensorKind` :17-21, `InstalledSensor` :24-39, `ScoutingFocus` :60, `ScoutingObservation` :62-71 |
| `src/farmbench/tools/registry/info-economy.ts` | `infoEconomyToolEntries` :271, `buy_sensor` :275-425, `get_sensors` :430-465, `scout_field_visit` :628-786, `run_strip_trial` :865-1055, `get_trial_results` :1061-1091; `MAX_SENSORS` :110; price/duplicate/cap/hours logic :297-402; strip-trial noise :979-991 |
| `src/farmbench/tools/registry/info-records.ts` | `toSensorState` :28-39 (field_sensor + yield_monitor → `SensorState.kind='yield_monitor'` :38) |
| `src/farmbench/tools/registry/field-work.ts` | `scout_field` :699, `scoutingSensorMultiplier('pest')` :844-859 |
| `src/farmbench/engine/scouting.ts` | `createScoutingRecord` :251-273, `scoutingObservation` :189-239, stand values :182-183 |
| `src/farmbench/engine/strip-trials.ts` | `trialYearResult` :441-528 (hidden truth :463-464, published means/CI :514-527), plot noise :465 |
| `src/farmbench/engine/sensor-irrigation.ts` | `moistureNoiseMultiplier` :195-236 (kind filter :198-203, `publishedSensorNoiseMultiplier` :215), `sensorIrrigationAdvice` :239-268, `recalibrateSensor` :326+, :352 |
| `src/farmbench/engine/scoring.ts` | import :22, `sensorCapitalCents` :361-381, NAV consumers :817/853/905/964/987/1067/1099/1395 |
| `src/farmbench/tools/registry/info-common.ts` | `payCash` :55-82 (single ledger entry + cash recompute) |
| `src/farmbench/engine/observe.ts` | advisory basis :877-906, info projection slice :4114-4167 |
| `src/farmbench/tools/registry/observe.ts` | `weatherSensorMultiplier` consumer :540-543 |
| `src/farmbench/tools/registry/info-advice.ts` | weather/market sensor multipliers :547-549 |
| `src/farmbench/tools/registry.ts` | `TOOL_REGISTRY` :844-905, `TOOL_BY_NAME` uniqueness :907-917, `isAgentAdmitted` :962-964, `providerVisibleTools` :968-970, phase index :983-999, `availableToolsForState` :1054-1088, `exportToolSchemas` :1157+, `DRY_RUN_DOMAINS` :235-247, info-economy import :58 / spread :145 |
| `src/farmbench/tools/registry-types.ts` | `stringArgAny` :220-231, `normalizeToolArgKeys` :354-402 |
| `src/farmbench/runner/dispatcher.ts` | `invokeTool` :944-966, idempotency cache :950-951 |
| `src/farmbench/runner/tool-validation.ts` | `CALLER_ATTESTATION_ARG_KEYS` :77-95, `callerAttestationIgnoredArgs` :102-105, `unsupportedToolArgs` :134-160, `validateToolArgs` :252-327 |
| `src/farmbench/catalog/data/sensors/sensors.json` | yield_monitor row :31-53 |
| `src/farmbench/catalog/sensors.ts` / `catalog/loader.ts` / `public/catalog.ts` | `loadSensorCatalog` :9-13, bundle load :273, public export :133; no live tool reads `context.catalog.sensors` |
| `src/farmbench/engine/automation-assets.ts` | `sellAutomationAsset` :552+ (automation assets, not sensors) |
| `src/farmbench/providers/prompt.ts` | `buildDayPrompt` — no sensor-specific section (source-verified absence) |
| Design docs | `lat.md/information-programs.md#Sensors and subscriptions` :21-27; `lat.md/catalog-domains.md#Water, sensors, and contracts` :37-41; `lat.md/land-water.md` :83-104; `lat.md/crops.md#Yield and harvest` :54-60; root `README.md` |

## Verification checks and outcomes

| Check | Outcome (source-verified) |
|---|---|
| Exactly one registry entry per entity tool | `buy_sensor`, `get_sensors`, `scout_field_visit`, `run_strip_trial`, `get_trial_results` each appear once; uniqueness asserted at `registry.ts:911-914`. |
| Exported schema admits aliases/alternatives | Generated schemas + `normalizeToolArgKeys` mirror snake_case to camelCase; `stringArgAny` reads each spelling; closed provider schemas (`additionalProperties: false`). |
| No caller-forged price/id settled | Id via `sensorDefinition` throw → `UNKNOWN_ID`; price always `sensor.costCents * quantity`; caller price keys rejected/echoed (`tool-validation.ts`). |
| One field-bound install, duplicates refused | Field lookup + `sensorAppliesToField` + `duplicateActiveSensor` + explicit `quantity > 1` refusal; unique id from sensor count. |
| Noise derived from published accuracy | `publishedSensorNoiseMultiplier` / installed `noiseMultiplier` (0.6) used by scouting, strip trials, weather, and (for accepted kinds) irrigation advice. |
| Hidden yield never leaks | `strip-trials.ts` hidden `trueYieldA/B` not published; scouting publishes noisy values + bands; `observe.ts` info slice labelled advisory, `settlementInput: false`. |
| View reaches agent | Via `get_sensors`, `scout_field_visit`, `run_strip_trial`, `get_trial_results`, `get_scouting_history` tool results and the observation `info` slice; not via `buildDayPrompt`. |
| One purchase expense / one NAV residual | Single `payCash` ledger pair; `scoring.ts#sensorCapitalCents` 42,000c by `sensorId`, zero at expiry; `get_sensors.residualBySensorId` agrees. |
| Canonical yield unaffected | No sensor read in `engine/yield.ts`, `engine/harvest.ts`, `engine/crop-completion*.ts`, or harvest settlement paths. |
| Persistence across boundaries | `infoNetwork.sensors` + `state.sensors` mirrors; expiry absolute-day; cap/duplicate use `activeSensors` so expired units are replaced, not leaked. |
| 365-day terminal-state reachability | **Not verified** — no runtime probe/test run. Static guard paths (insufficient funds, hours, duplicates, cap) fail non-destructively. |

## Limits

- No fixed-seed dispatcher run: cannot claim any tool path *succeeds* at runtime, cannot confirm a 365-day run reaches terminal state without harness faults, and cannot establish economic viability beyond the source-derived price/residual arithmetic.
- No LLM/provider call: prompt-facing observability is assessed from `buildDayPrompt`/`buildObservation` source, not from a rendered prompt.
- Source-derived arithmetic proves the strip-trial and per-pass wiring gap and the NAV-neutral residual; it does not prove runtime success.
- Prior commit-dated artifacts are not treated as proof of current behavior.
