# Verification

Date: 2026-12-29. Evidence classes used: `source-verified` only; no committed artifact was treated as proof of current behaviour and no `runtime-probed` claim is made.

## Method

1. Read the required design docs: `README.md`, `CHANGELOG.md`, and every non-test Markdown file directly under `lat.md/` (`lat.md/tests/**` and `lat.md/.cache/**` excluded), with focus on `land-water.md`, `information-programs.md#Sensors and subscriptions`, `catalog-domains.md#Water, sensors, and contracts`, `precision-agronomy.md#Variable rate`, `scheduler.md#Economy, information and capacity`, and the implementation maps `tool-catalog.md`, `tool-plumbing.md`, `tools.md`.
2. Re-derived the loop from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `invokeTool` → handler → engine mutation → Night/scheduler → observation → ledger/scoring → invariants.
3. Inspected the exported schemas for `buy_sensor`, `get_sensors`, `schedule_irrigation`, `irrigate_field`, `recalibrate_sensor` and `get_observation` through a read-only call to `exportToolSchemas()` (no dispatcher, no fixed-seed run).
4. Evaluated the pure `moistureNoiseMultiplier` function at fixed synthetic states to produce the drift/recalibration table in stage 3 (source-derived arithmetic; not a runtime probe of the dispatcher).
5. Confirmed no runtime probe was run (`bun test`, full check chain, and providers were not executed).

## Symbols verified in current source

| Symbol | File | Present | Callers in `src/` |
|---|---|---|---|
| `SENSOR_CATALOG` | `engine/info-sensors.ts` | yes | `observe.ts`, `info-economy.ts`, `info-value.ts`, `scoring.ts` |
| `publishedSensorNoiseMultiplier` | `engine/info-sensors.ts` | yes | `sensor-irrigation.ts` (lines 241, 379) |
| `sensorDefinition` | `engine/info-sensors.ts` | yes | `info-economy.ts`, `info-sensors.ts` |
| `sensorAppliesToField` | `engine/info-sensors.ts` | yes | `createInstalledSensor` |
| `createInstalledSensor` | `engine/info-sensors.ts` | yes | `info-economy.ts` (`buy_sensor`) |
| `duplicateActiveSensor` | `engine/info-sensors.ts` | yes | `info-economy.ts` (`buy_sensor`) |
| `activeSensors` | `engine/info-sensors.ts` | yes | `info-economy.ts`, `info-value.ts`, `info-sensors.ts` |
| `sensorNoiseMultiplier` | `engine/info-sensors.ts` | yes | `info-economy.ts` (scout, strip trial) |
| `sensorResidualCents` | `engine/info-sensors.ts` | yes | `scoring.ts` (fallback only; catalog path used) |
| `sensorIrrigationAdvice` | `engine/sensor-irrigation.ts` | yes | `observe-views.ts`, `crop-animal-expansion.ts` |
| `moistureNoiseMultiplier` | `engine/sensor-irrigation.ts` | yes | via `sensorIrrigationAdvice` |
| `moistureSensorCoverage` | `engine/sensor-irrigation.ts` | yes | `observe-views.ts` |
| `advanceSensorDriftNight` | `engine/sensor-irrigation.ts` | yes | `machinery-system.ts:734` |
| `recalibrateSensor` / `sensorRecalibrationAction` | `engine/sensor-irrigation.ts` | yes | `machinery-repair.ts` (`recalibrate_sensor`) |
| `settleVariableIrrigation` | `engine/variable-irrigation.ts` | yes | `water-rights.ts:1890` |
| `applyIrrigateCompletion` | `engine/water-rights.ts` | yes | `crop-completion.ts:1775` |
| `checkIrrigationFeasibility` | `engine/water-rights.ts` | yes | `field-work-irrigation-gates.ts`, observation probe |
| `infoEconomyToolEntries` | `tools/registry/info-economy.ts` | yes | `registry.ts` |
| `sensorCapitalCents` | `engine/scoring.ts` | yes | `computeNav` (once) |
| `assertSensors` | `engine/state/invariants-sensing-marketing-water.ts` | yes | invariant sweep |

## Checks performed

| Check | Result |
|---|---|
| Cited `src/...ts#symbol` anchors | 21 checked, 0 missing |
| Cited `lat.md` references | resolved (`information-programs`, `land-water`, `catalog-domains`, `precision-agronomy`, `scheduler`) |
| `buy_sensor` / `get_sensors` / `schedule_irrigation` / `irrigate_field` / `recalibrate_sensor` provider-visible | all `true` via `providerVisibleTools()` |
| Catalog row `soil_moisture_probe` | present, price 24,000¢, noise 0.62, lifetime 1,460 days, coverage 60 acres |
| Caller-forged price or accuracy accepted | no (handler reads catalog only; `subscribe` rejects `noiseMultiplier`; sensor tools have no accuracy arg) |
| Duplicate install / `quantity > 1` | refused (`DUPLICATE_SENSOR`) |
| Unbound / unknown field install | refused before cash (`VALIDATION_ERROR`, `UNKNOWN_FIELD`) |
| Expired probe enters band | no (`sensorLive` → `sensorExpired`) |
| Drift reaches band | yes (`serviceNoise`) |
| Truth leak in observation | yes — `soilWaterMm` exact under default `full` (SENS-01) |
| Drift recovery curve | one recalibration permanently restores 0.62 (SENS-02) |
| Settlement once-only and ledger-consistent | yes (completion path posts one utilities/cash entry; failure path guards) |
| NAV residual | counted once via `sensorCapitalCents`; equals cost while within lifetime |
| Runtime dispatcher probe | **not performed** (no operator authorization; source-only audit) |

## What remains unverified

- No fixed-seed 365-day dispatcher run was executed, so no claim is made about observed `get_observation` payloads, actual advice values under a specific seed, or realised NAV after a season of probe use.
- The economic conclusion (zero return in the default observation mode) is a source-derived consequence of SENS-01; if the observation is intentionally `full` for standard runs by design, the finding should be treated as a product calibration question rather than a code bug.
- Golden/reference artifacts, tests and catalogs were not modified or regenerated in this audit.
