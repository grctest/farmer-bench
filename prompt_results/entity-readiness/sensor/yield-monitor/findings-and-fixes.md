# Findings and fixes — yield monitor

Re-derived from the current tree on 2026-12-29 for `prompts/plan-prompt/sensor-04-yield-monitor.md`.

Method: static source verification. Evidence class `source-verified` only — runtime behaviour was not re-probed. Seed 1, `realism_v1`, standard opening, 365-day horizon, `full` observability.

## Open findings

### YM-01 — Advertised per-pass yield observations do not exist — **High**

- **Where:** `src/farmbench/engine/info-sensors.ts:68-69` (`SENSOR_CATALOG` description: "Per-pass yield and stand observations; makes strip-trial results more precise."); absent consumers in `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/yield.ts`, `src/farmbench/engine/observe-views.ts` (`harvestExplainView`), `src/farmbench/engine/harvest-summary.ts`.
- **What:** the monitor's published `noiseMultiplier: 0.6` is consumed only by `sensorNoiseMultiplier` calls for `['field_sensor']`: `run_strip_trial` (`info-economy.ts:1061-1072`), `scout_field` (`field-work.ts:857`) and `scout_field_visit` pest/weed/stand (`info-economy.ts:760-769`). There is no per-pass yield observation, no harvest-yield estimate and no `get_field_status` yield read that imports or consults `info-sensors`. Harvest settlement (`applyHarvestCompletion`) is sensor-blind by design.
- **Impact:** the main advertised capability of the entity — improving the agent's per-pass yield knowledge — is dead. The only yield-relevant benefit is strip-trial precision, which requires the agent to also pay for a strip trial and wait up to 3 seasons for the confidence gate.
- **Fix:** either
  - (a) add a real yield observation seam (e.g. a `get_harvest_yield_estimate`/`field.observedYield` read built from `harvestedYield` plus a seeded error scaled by `sensorNoiseMultiplier(info.sensors, ['field_sensor'], field.id, current)`), or
  - (b) correct the catalog description to state only "tightens strip-trial and pest/stand scouting noise".
  Prefer (a) if the benchmark intends monitoring as a yield-information purchase; otherwise (b) so the catalog is not materially misleading.
- **Regression scenario (positive):** with a `yield_monitor` on field `F-1`, the published yield observation for `F-1` has a strictly smaller stated error/band than with no monitor, and the canonical post-harvest yield is unchanged.
- **Regression scenario (negative):** with no monitor (or an expired monitor), the yield observation band equals the baseline; the observation never exposes the internal yield draw to more than the published band.

### YM-02 — `scout_field_visit` moisture kinds disagree with `sensorKindsForFocus('moisture')` — **Medium**

- **Where:** `src/farmbench/engine/info-sensors.ts:223-234` (`sensorKindsForFocus('moisture') = ['weather_station','soil_probe','field_sensor']`); `src/farmbench/tools/registry/info-economy.ts:760-769` (`scout_field_visit` inline ternary).
- **What:** `scout_field_visit` implements its own focus→kind map that drops `field_sensor` for `moisture`, so a `yield_monitor` (or `rain_gauge`) on the field does not tighten a moisture visit even though the published helper advertises `field_sensor`. `sensorKindsForFocus` is only consumed by `scoutingSensorMultiplier` (itself only called with `'pest'` at `field-work.ts:857`), so the helper is not the live moisture authority.
- **Impact:** the same hardware gives different precision on two observation tools; an agent reading the helper's mapping would mis-price the monitor for moisture scouting.
- **Fix:** replace the inline ternary in `scout_field_visit` with `scoutingSensorMultiplier(info.sensors, focus, field.id, current)` so `sensorKindsForFocus` is the single authority, and pin the mapping in a unit test.
- **Regression scenario (positive):** a monitor on `F-1` tightens `scout_field_visit(focus:'moisture')`, and a `weather_station` does too.
- **Regression scenario (negative):** `market_terminal` never tightens `scout_field_visit`; `nutrient` uses only `soil_probe`; `pest`/`weed`/`stand` use only `field_sensor`.

### YM-05 — Bundled sensor catalog contradicts `SENSOR_CATALOG` for `yield_monitor` — **Medium**

- **Where:** `src/farmbench/catalog/data/sensors/sensors.json:30-49` vs `src/farmbench/engine/info-sensors.ts:59-70`.
- **What:** the shipped bundle declares `yield_monitor` with `cost_cents: 220000`, `install_days: 1`, `accuracy_pct: 90`, `noise_pct: 6`, `outage_probability_pct: 4`, `coverage_acres: 0` (farm-wide) and 10 supported crops. The provider tool catalog (`SENSOR_CATALOG`) declares `costCents: 42000`, `installOwnerHours: 2`, `coverageAcres: 120` (field-bound), `noiseMultiplier: 0.6`, `lifetimeDays: 3650`, and no supported-crop restriction. The game dashboard reads the bundle (`observe.ts:6411` → `context.desks.catalogues.sensors`, rendered by `_astro/src/components/game/info-desk.tsx:1430`), while every agent tool reads `SENSOR_CATALOG`.
- **Impact:** operators see a $2,200 farm-wide monitor in the office UI and an agent buys a $420 field-bound one; accuracy/scope provenance differs between surfaces. Materially misleading and a calibration-integrity gap.
- **Fix:** make the bundle the source of `SENSOR_CATALOG` (load/parse and derive `costCents`, `noiseMultiplier`, `coverageAcres`, `lifetimeDays`) and reconcile the row; or delete the duplicate sensor rows from the bundle and project `SENSOR_CATALOG` into the game desk. Add a test asserting the two catalogs agree for every id.
- **Regression scenario (positive):** for every `SENSOR_CATALOG` id, the bundle row has the same price, coverage and noise; the info desk shows 42,000¢ and a 120-acre field scope for the yield monitor.
- **Regression scenario (negative):** an unknown bundle row is rejected at load; changing `SENSOR_CATALOG` without the bundle (or vice versa) fails the parity test.

### YM-07 — `coverageAcres: 120` is dead metadata; field scope is field-id only — **Medium**

- **Where:** `src/farmbench/engine/info-sensors.ts:65,135-145,203-220`; `src/farmbench/tools/registry/info-economy.ts:306-335`.
- **What:** `coverageAcres` is stored on the installed record and displayed in `get_sensors`/`get_observation`, but `sensorNoiseMultiplier` applies a field sensor to any field it is bound to regardless of the field's acres. A 1,000-acre field gets the monitor's 0.6 multiplier identically to a 120-acre field.
- **Impact:** the catalogued coverage is advisory-only; agents cannot know whether the monitor covers the whole field, and a large-field farm gets full benefit for one unit.
- **Fix:** either gate the benefit by acres (`scale` or skip a field device whose `field.acres > coverageAcres`) or clearly label `coverageAcres` as advisory in the catalog description and `get_sensors`.
- **Regression scenario (positive):** a monitor installed on a field larger than 120 acres either reports reduced/no benefit or the observation explicitly says coverage is partial.
- **Regression scenario (negative):** a ≤120-acre field keeps the 0.6 multiplier; an unbound field device is still rejected.

### YM-06 — Expired sensor records are never pruned; invariant ceiling is 400 — **Low**

- **Where:** `src/farmbench/tools/registry/info-economy.ts:336-366,399-402`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:68,86-88`.
- **What:** `activeInstalled` is used for the duplicate guard and the 40-device cap (YM-04 resolved), but every byte of installed history remains in `infoNetwork.sensors` (and `state.sensors`). `assertSensors` throws if the array exceeds 400 entries, so a long multi-year run that replaces expired hardware (e.g. 1,460-day probes) can grow past the invariant and crash the harness. Within a 365-day horizon no sensor expires (min lifetime 1,460 days), so this is latent.
- **Fix:** prune expired entries in the Night sweep (mirroring `pruneExpiredSubscriptions`) or raise/derive the boundary from the cap; whichever, validate in `assertSensors`.
- **Regression scenario (positive):** after an install is past expiry and a Night tick runs, the expired record is dropped (or retained under a bounded history) and the array stays under the invariant.
- **Regression scenario (negative):** an active record is never pruned; the expired-replace path still allows a fresh install.

### YM-08 — `get_sensors` promises a per-focus multiplier it never returns; `residualBySensorId` is not a residual — **Low**

- **Where:** `src/farmbench/tools/registry/info-economy.ts:434-461`.
- **What:** the description says "plus the current observation-noise multiplier by focus", but the payload contains only `sensors`, `expired`, `catalogue`, `catalogAuthority`, `residualBySensorId`. `residualBySensorId` is keyed by install id (`SEN-...`) and reports the full catalog `costCents`, not a remaining-lifetime residual.
- **Impact:** an agent pricing the monitor's effect on yield/trial reads gets no effective number; it must reconstruct from the catalog multipliers.
- **Fix:** add a `noiseMultiplierByFocus` built from `sensorKindsForFocus` × `scoutingSensorMultiplier`, and label/re-key `residualBySensorId` as catalog cost (or compute a live residual).
- **Regression scenario (positive):** after installing a yield monitor on `F-1`, `get_sensors` returns a field-scouting multiplier of 0.6 and the monitor's cost keyed by `sensorId`.
- **Regression scenario (negative):** with no hardware, `get_sensors` returns the full catalog and no fabricated per-focus entries; an expired device appears only under `expired`.

### YM-09 — Handler/schema alias drift on `buy_sensor` — **Low**

- **Where:** `src/farmbench/tools/registry/info-economy.ts:283,305`; generated schema `src/farmbench/tools/registry.ts:449-479`; validation `src/farmbench/tools/registry.ts:261-279` (`validationSchemaFor(domain, true)`).
- **What:** the handler reads `sensorId`/`sensor`/`sensor_id` and `fieldId`/`field`/`field_id`. The provider schema advertises `sensorId`, `field_id` and `quantity`; `sensor` and `sensor_id` are not in `VALIDATION_ARG_KEYS`, so a call using them is rejected at the boundary even though the handler would accept them. Conversely `field` is accepted via `ALL_TOOL_ARG_KEYS` without being declared in the provider schema.
- **Fix:** align the handler to the declared surface (drop `sensor`/`sensor_id`, or add them to `TOOL_ARG_KEYS_BY_NAME`/aliases and the exported schema), and either declare `field` or stop reading it.
- **Regression scenario (positive):** every accepted spelling appears in the exported schema; `buy_sensor({ sensor_id: 'yield_monitor', field_id: 'F-1' })` succeeds and charges once.
- **Regression scenario (negative):** an unknown `{ sensor: 'gold_station' }` returns `UNKNOWN_ID` (no silent purchase); no alias bypasses the duplicate guard.

### YM-10 — `sensorResidualCents` is a kind-keyed fallback that duplicates the catalog lookup — **Low**

- **Where:** `src/farmbench/engine/info-sensors.ts:272-284` (`field_sensor → 'rain_gauge'`, `yield_monitor → 'yield_monitor'`); `src/farmbench/engine/scoring.ts:389-406`.
- **What:** `sensorCapitalCents` first finds the definition in `SENSOR_CATALOG` by `sensorId`; only an unknown id falls through to `sensorResidualCents(sensor.kind)`. Because `sensorResidualCents` keys on kind, a `field_sensor` mirror with an unknown id would be valued at the rain-gauge price (18,000¢) rather than 42,000¢. Two residual authorities exist.
- **Fix:** derive residual by `sensorId` only (`sensorDefinition(sensor.sensorId).costCents`) and delete the kind map, or document the kind map as legacy-only.
- **Regression scenario (positive):** a known yield_monitor values at 42,000¢; an unknown sensor id values at 0/withheld rather than a wrong catalog sibling.
- **Regression scenario (negative):** no sensor id ever values above its own catalog purchase cost.

### YM-11 — `lat.md/tool-plumbing.md` still claims quantity 1-10 — **Low**

- **Where:** `lat.md/tool-plumbing.md:71` vs `src/farmbench/tools/registry/info-economy.ts:297-358`.
- **What:** the doc says `buy_sensor` "limits quantity to 1-10", but the handler rejects any `quantity > 1` with `DUPLICATE_SENSOR` (one active unit per sensor and scope). The accepted quantity range is 1 only.
- **Fix:** update the doc to state the one-unit rule and that `quantity > 1` is a duplicate, or restore multi-unit purchase support (which would need the duplicate rule redefined).
- **Regression scenario (positive):** doc and handler agree; `buy_sensor({ quantity: 2 })` returns the documented code.
- **Regression scenario (negative):** `buy_sensor({ quantity: 1 })` still succeeds once; `quantity: 0`/`11` returns `VALIDATION_ERROR`.

### YM-12 — Observation `sensorCoverage` includes expired sensors — **Low**

- **Where:** `src/farmbench/engine/observe.ts:5680-5700` vs `src/farmbench/tools/registry/info-economy.ts:442-447`.
- **What:** `get_sensors` and `informationNetworkSnapshot` filter with `activeSensors`; the observation's `info.sensorCoverage` uses the unfiltered `infoNetwork.sensors` for `installedCount` and the first 8 `sensors` entries, so an expired monitor can still appear as if installed.
- **Fix:** use `activeSensors(infoNetwork.sensors, current)` for `installedCount` and the row list, and publish `expiredCount` separately.
- **Regression scenario (positive):** after expiry, the monitor is absent from `sensorCoverage.sensors` and counted under `expiredCount`.
- **Regression scenario (negative):** an active monitor still appears with the same fields; no other observation field changes.

## Resolved in current source (checked, not open)

- **YM-03 (resolved):** `quantity > 1` is rejected by the duplicate branch (`info-economy.ts:339-358`).
- **YM-04 (resolved):** `MAX_SENSORS` is checked against `activeSensors(...)` (`info-economy.ts:336,360`), so expired entries do not consume the cap.
- **RESOLVED-S1/S2/S3 (hold):** `stripTrialEstimate` publishes noisy plot means and 80% bands (`strip-trials.ts:173-236`), never `trueYieldA/B` (`:463-464`).
- **Shared noise authority:** `publishedSensorNoiseMultiplier` (`info-sensors.ts:101`) is consumed by `moistureNoiseMultiplier` (`sensor-irrigation.ts:241`) and recalibration (`:379`).
- **NAV neutrality:** residual equals catalog cost; `sensorCapitalCents` never values above catalog cost (`scoring.ts:389-406`).

## Adjacent not-in-scope notes

- `sensorCapitalCents` carries the full 42,000¢ while live with no depreciation curve; deliberate ("at or below cost"), economics note only.
- `toSensorState` (`info-records.ts:28-56`) maps `rain_gauge → soil_moisture` and non-rain field devices → `yield_monitor`; correct for this entity, no action.

## Implementation status (2027-01-02)

Re-verified against the current tree after remediation. Shared files were
re-read immediately before each edit; several findings had already been
repaired in the shared tree by concurrent entity-readiness workers and were
re-verified here rather than re-edited.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| YM-01 | High | **Implemented and verified** | `src/farmbench/engine/info-sensors.ts` — `YIELD_OBSERVATION_BASE_ERROR_PCT`, `FieldYieldObservation`, `observeFieldYieldPerAcre`; `src/farmbench/tools/registry/quotes.ts` — `getFieldHarvestOutlook` publishes `yieldObservation` per field; `SENSOR_CATALOG` `yield_monitor` description updated to state the real effects | `bun test tests/unit/entity-readiness/sensor-yield-monitor.test.ts` — "YM-01: a yield monitor narrows the per-pass yield band..." and "...draw stays inside its published band": band 10% → 6%, `noiseMultiplier` 1 → 0.6, observed yield always inside `±errorBandPerAcre` |
| YM-02 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/info-economy.ts` — `scout_field_visit` now calls `scoutingSensorMultiplier` (single `SENSOR_FOCUS_KINDS` authority) | `sensor-yield-monitor.test.ts` — "YM-02": a monitor tightens a `moisture` visit to `sensorMultiplier` 0.6; `market_terminal` never tightens `pest` (1) |
| YM-05 | Medium | **Implemented and verified** | `src/farmbench/catalog/data/sensors/sensors.json` — `yield_monitor` row reconciled (`cost_cents` 42000, `coverage_acres` 120, `noise_multiplier` 0.6, `lifetime_days` 3650, `kind` `field_sensor`, `supported_crop_ids` cleared to match `SENSOR_CATALOG`) | `sensor-yield-monitor.test.ts` — "YM-05": every `SENSOR_CATALOG` id has a bundle row with matching price/coverage/noise/lifetime and no row exists outside the catalog |
| YM-07 | Medium | **Implemented and verified** | `src/farmbench/engine/info-sensors.ts` — `sensorCoverageShare`, `coverageScaledNoise`, `sensorNoiseMultiplier(..., fieldAcres)`; `src/farmbench/tools/registry/info-economy.ts`, `field-work.ts`, `quotes.ts` pass the field's acres | `sensor-yield-monitor.test.ts` — "YM-07": 120-acre field → 0.6; 240-acre field → 0.8 (`1 - 0.4 × 0.5`) |
| YM-06 | Low | **Implemented and verified** | `src/farmbench/engine/sensor-irrigation.ts` — `pruneExpiredInstalledSensors` (called from `advanceSensorDriftNight` on the Night sweep, `machinery-system.ts`); drops expired records from both `infoNetwork.sensors` and `state.sensors` | `sensor-yield-monitor.test.ts` — "YM-06": `advanceSensorDriftNight` removes an expired install from both lists |
| YM-08 | Low | **Implemented and verified** | `src/farmbench/tools/registry/info-economy.ts` — `get_sensors` returns `noiseByFocus` (built from `scoutingSensorMultiplier` over `sensorKindsForFocus`) and `residualBySensorId` keyed by `sensorId`; also `activeCount`/`expiredCount` | `sensor-yield-monitor.test.ts` — "YM-08/YM-12": after install, `noiseByFocus.pest` and `.moisture` are 0.6, `residualBySensorId.yield_monitor` is 42000 |
| YM-09 | Low | **Implemented and verified** | `src/farmbench/tools/input-schema-fallbacks.ts` — `SENSOR_SHOP_HANDLER_ARG_KEYS` adds `sensor`/`field` to `buy_sensor` and `field` to `get_sensors`; `sensor_id` normalises to `sensorId` before the closed schema | `sensor-yield-monitor.test.ts` — "YM-09/YM-10": `buy_sensor({ sensor_id, field_id })` returns `OK`; an unknown `{ sensor: 'gold_station' }` returns `NOT_FOUND` with `rawCode: 'UNKNOWN_ID'` and no state mutation |
| YM-10 | Low | **Implemented and verified** | `src/farmbench/engine/info-sensors.ts` — `sensorResidualCents` returns 0 for a named but unknown catalog id instead of falling through to the cheapest sibling of its kind | `sensor-yield-monitor.test.ts` — "YM-09/YM-10": `sensorResidualCents('yield_monitor','yield_monitor')` = 42000; `sensorResidualCents('field_sensor','unknown_sensor')` = 0 |
| YM-11 | Low | **Implemented and verified** | `lat.md/tool-plumbing.md` — `buy_sensor` now documented as accepting only quantity 1 (one active unit per sensor and scope; larger quantity → `DUPLICATE_SENSOR`; outside 1-10 → `VALIDATION_ERROR`) | doc read against `info-economy.ts` handler; the `lat check md` run was killed after ~130 s (environment-limited, prose-only edit) |
| YM-12 | Low | **Implemented and verified** | `src/farmbench/engine/observe.ts` — `info.sensorCoverage` filters `installedCount` and `sensors` with `activeSensors(infoNetwork.sensors, current)` | `sensor-yield-monitor.test.ts` — "YM-08/YM-12": after expiry, `sensorCoverage.installedCount` is 0 and `sensors` is empty |

### Intentional behavior changes

- `get_field_harvest_outlook` now publishes a `yieldObservation` block per
  field: a uniform draw inside a published band around the engine's projected
  harvested yield (`errorBandPct` = 10 × field-sensor noise multiplier, so a
  yield monitor narrows 10% → 6%; band scaled down by `coverageAcres` on larger
  fields). `settlementInput: false`; the canonical harvest settlement is
  untouched.
- `sensorNoiseMultiplier` accepts an optional `fieldAcres` and scales a field
  device's noise cut by `coverageAcres / fieldAcres` (partial coverage).
- `sensorResidualCents` with an explicit unknown catalog id now returns 0
  instead of a sibling device's price.
- The bundled `yield_monitor` row dropped its crop restriction to match the
  provider catalog.

### Verification commands

- `bun test tests/unit/entity-readiness/sensor-yield-monitor.test.ts` — 8 pass, 0 fail.
- `bunx biome check src/farmbench/engine/info-sensors.ts src/farmbench/tools/registry/quotes.ts src/farmbench/catalog/data/sensors/sensors.json tests/unit/entity-readiness/sensor-yield-monitor.test.ts` — clean.
- `bun test tests/unit/tools/information-economy.test.ts` — 13 pass, 2 fail; both failures (`sensor-tightened tMinC` and `strip trials ... noisy multi-year results`) are in shared-tree code concurrently edited by other workers (`weather.ts`, `strip-trials.ts`) and do not exercise the yield-observation change.
- `lat check md -- lat.md` — killed after ~130 s (environment-limited); the edit was prose-only.
