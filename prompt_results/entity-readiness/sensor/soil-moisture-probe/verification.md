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

---

## Implementation verification (2027-01-02)

Runtime evidence for the implemented findings. All commands were run from the repo root; each `bun test` command is a single file.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/sensor-soil-moisture-probe.test.ts` | PASS — 10 pass, 0 fail (SENS-01 ×2, SENS-02 ×2, SENS-03, SENS-04, SENS-05, SENS-06, SENS-07 ×2) |
| `bun test tests/unit/engine/sensor-service-state.test.ts` | PASS — 8 pass, 0 fail (stale "accuracy rises on a fresh sensor" assertion replaced with the capped-accuracy / drift-recovery contract) |
| `bun test tests/unit/runner/observability-fidelity-contracts.test.ts` | PASS — 13 pass, 0 fail (get_fields now compared on its sensor-informed band) |
| `bun test tests/unit/runner/agent-surface.test.ts` | PASS — 17 pass, 0 fail (noisy perturbation asserted on soil temperature, not removed soilWaterMm) |
| `bun test tests/unit/entity-readiness/sensor-rain-gauge.test.ts` | PASS — 7 pass, 0 fail |
| `bun test tests/unit/entity-readiness/sensor-farm-weather-station.test.ts` | PASS — 6 pass, 0 fail |
| `bun test tests/unit/entity-readiness/sensor-market-data-terminal.test.ts` | PASS — 6 pass, 0 fail |
| `bun test tests/unit/entity-readiness/sensor-yield-monitor.test.ts` | PASS — 8 pass, 0 fail (YM-07 coverage scaling agrees with SENS-04) |
| `bun test tests/unit/agent-readiness-v6-precision-agronomy-farmer.test.ts` | PASS — 13 pass, 0 fail (soil-test verification gate unchanged) |
| `bun test tests/unit/entity-readiness/seams-soil-test-nitrate-credit-recommendation.test.ts` | PASS — 9 pass, 0 fail (get_field_status verification gate unchanged) |
| `bunx tsc --noEmit --ignoreConfig --skipLibCheck --strict <touched engine/registry modules>` | PASS — no diagnostics |
| `bunx biome check <touched src + test files>` | PASS on changed hunks (4 format fixes applied; only pre-existing lint warnings remain in the shared files) |
| `bun run types` (whole repo `tsc --noEmit`) | Environment-limited — terminated at the 280 s budget on the shared machine |
| `lat check` / `lat check md` | Environment-limited — `lat check` completed with 335 pre-existing repo-wide errors (not in the touched sections); `lat check md` timed out at 120 s |

### Fresh evidence class

- `runtime-probed` for the ten new entity regression tests and the ten updated/sibling test files listed above.
- `source-verified` for the lat.md edits (`information-programs.md` Sensors paragraph, `land-water.md` Irrigation sensing).

### What remains unverified

- No fixed-seed 365-day economic re-probe was executed; the economic claim is now a source-derived consequence of closing the truth leak and removing the recalibration exploit.
- Whole-repo type check and `lat check` were not completed due to the environment time budget; the scoped type check and targeted tests cover the touched modules.
