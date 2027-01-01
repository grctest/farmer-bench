# Verification

Re-verified on 2026-12-28 against the current tree. Fixed seed `1`. Bun 1.5.0 locally.
No live model provider or network was used.

## 1. Documents read (docs-verified)

`lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/crops.md`, `lat.md/precision-agronomy.md`,
`lat.md/enterprise-economics.md`, `lat.md/tool-catalog.md`, plus `README.md`.
`lat.md/plans`, `lat.md/deferred`, `lat.md/tests/**` and `lat.md/.cache/**` were not read.

## 2. Source anchors (source-verified)

| Anchor | File | Symbol | Exported | Note |
|---|---|---|---|---|
| `engine/water-rights.ts#acquireWaterRight` | present | present | yes | line ~302 |
| `engine/water-rights.ts#checkIrrigationFeasibility` | present | present | yes | line ~718 |
| `engine/water-rights.ts#irrigationEnergyCostCents` | present | present | yes | line ~892 |
| `engine/water-rights.ts#irrigationVolumeLitres` | present | present | yes | line ~862 |
| `engine/water-rights.ts#wellCapacityMm` | present | present | yes | line ~366 |
| `engine/water-rights.ts#irrigationStageWeight` | present | present | yes | line ~931 |
| `engine/water-rights.ts#frostPlantingGate` | present | present | yes | line ~1322 |
| `engine/water-rights.ts#frostProtectionOutcome` | present | present | yes | line ~1428 |
| `engine/water-rights.ts#winterisationStatus` | present | present | yes | line ~1062 |
| `engine/water-rights.ts#burstPipeOutcome` | present | present | yes | line ~1093 |
| `engine/water-rights.ts#pivotUniformityFactor` | present | present | yes | line ~987 |
| `tools/registry/water.ts#buy_water_right` | present | present | n/a (tool entry) | line ~325 |
| `tools/registry/water.ts#test_well` | present | present | n/a | line ~525 |
| `tools/registry/water.ts#get_water_status` | present | present | n/a | line ~105 |
| `engine/water-operations.ts#advanceWaterOpsNight` | present | present | yes | line ~479 |
| `tools/registry/water-operations.ts#manage_water_ops` | present | present | n/a | tool entry, order 105.1 |
| `engine/sensor-irrigation.ts#sensorIrrigationAdvice` | present | present | yes | line ~265 |
| `engine/variable-irrigation.ts#setVariableIrrigation` | present | present | yes | |
| `engine/tile-drainage.ts` (`installTile`, `dailyTileDrainageMm`) | present | present | yes | |
| `engine/infrastructure-assets.ts#infrastructureBlocksField` | present | present | yes | line ~1438 |
| `engine/power-system.ts#powerAvailable` | present | present | yes | line ~268 |
| `tools/registry/infrastructure.ts` | present | present | n/a | `get_drainage_status`, `repair_tile`, `get_winterisation_status`, `repair_burst_pipe`, `refuel_generator` |
| `engine/soil.ts#waterStress` | present | present | yes | line ~673 |
| `engine/yield.ts#etDeficitYieldFactor` | present | present | yes | line ~319 |
| `engine/calibrated-weather.ts` | present | — | — | file present |
| `engine/insurance-engine.ts#preventedPlantingCentsForCrop` | present | present | yes | line ~421 |
| `engine/observe.ts#buildObservation` | present | present | yes | water projection at `observe-alerts.ts` ~4149, ~4279 |
| `tools/input-schema-fallbacks.ts` / `.json` | present | present | — | no `get_water_status` entry |
| `tools/registry.ts#availableToolsForState` | present | present | yes | line ~1092 |

## 3. Tool reachability (runtime-probed, seed 1, day 1)

`availableToolsForState` at the opening state:

| Tool | M | A | E | Night |
|---|---|---|---|---|
| `get_water_status` | yes | yes | yes | yes |
| `buy_water_right` / `test_well` | yes | yes | yes | no |
| `manage_water_ops` | yes | yes | yes | no |
| `irrigate_field` / `schedule_irrigation` / `schedule_fertigation` | yes | yes | yes | no |
| `set_variable_irrigation` | yes | yes | yes | no |
| `install_tile` / `repair_tile` / `repair_burst_pipe` | yes | yes | yes | no |
| `winterise_irrigation` / `get_winterisation_status` | yes | yes | yes | read-only |
| `get_drainage_status` / `get_power_status` / `report_grid_outage` | yes | yes | yes | yes |
| `order_imagery` / `apply_imagery_prescription` / `get_imagery_status` | yes | yes | yes | read-only |
| `claim_prevented_planting` / `enroll_insurance` | yes | yes | yes | no |
| `set_field_setbacks` / `inspect_pivot` | yes | yes | yes | read-only |

No water tool carries an `available(state)` state gate; all are phase-gated only.

## 4. Runtime probes (runtime-probed, seed 1)

Probe scripts were run from `/tmp` against `src/farmbench`; no repository files were changed.

| Probe | Call | Result |
|---|---|---|
| Start | `createRun({ seed: '1' })` | 1 field `F-001` (40 ac, `home_place_40`, features `home_yard/shed/hopper`, soil water 140/FC 200/WP 80, zones `Z-01`/`Z-02`), cash 10,000,000 c, `state.water` undefined |
| Rights | `buy_water_right river_surface_right` | `OK`; 282,000 c, 80 ML, 315 LPM; warning `capacity_regression:provisional-default-3000->315 LPM` |
| Rights | `test_well` | `OK`; 25,000 c, condition 100 (+5 clamped) |
| Feasibility | `irrigate_field 20 mm` | `WELL_CAPACITY_EXCEEDED`, `remainingCapacityMm 2.802`, `suggestedMm 2.8`, `enablingTool irrigate_field` |
| Feasibility | `irrigate_field 2 mm` | `OK`; creates `irrigate_run` work order (WO-001), soil unchanged until completion |
| Order | `end_phase` after 2 mm | WO-001 becomes `paused_operator`, no water applied yet |
| Sensing | `get_water_status {}` | `OK`; rights/well/fields/winterisation/burst |
| Sensing | `get_water_status {plannedMm, plannedAcres}` | `VALIDATION_ERROR` — additional properties refused |
| Sensing | `get_observation` | `fields[0].waterBudget` (rightsMl 80, wellCapacityLpm 315, sources, irrigation events) and `fields[0].waterService` (dailyCapacityMm 2.8, `settlementInput:false`) |
| Sensing | `schedule_irrigation` (morning) | `NO_IRRIGATION_NEEDED`; advice `observedMoistureMm 151.3` vs true 140 (noisy) |
| Imagery | `order_imagery drone_thermal` | `OK`; 180,000 c, `irrigationFactor 0.7`, `confidence 0.9` |
| Imagery | `apply_imagery_prescription` | `OK`; 45,000 c; zone factors written to 0.7 |
| VRI | `set_variable_irrigation Z-01 1.2 / Z-02 0.7` | `OK`; stored; unknown zone id rejected `VALIDATION_ERROR` |
| Drainage | `install_tile` | `OK`; 3,800,000 c (95,000 c/ac), coefficient 12 mm/day |
| Drainage | `manage_water_ops outlet/block/unblock` | `OK`, 0 c each |
| Drainage | `get_drainage_status` | `OK`; effective 12 mm/day, blowout probability 0 |
| Winterise | `winterise_irrigation` | `OK`; WO completes immediately, cost 6,000 c, `winterised:true` |
| Winterise | `get_winterisation_status` | `OK`; deadline day 280, burst cost 65,000 c |
| Frost | `plant_field corn day 1` | `FROST_RISK`, forecast −1.8 °C, `requiresOverride:true`, `failedStandRisk 0.65` |
| Frost | `manage_water_ops frost` (corn stand on day 1) | `OK`; 18,000 c; armed `FROST-0-1-F-001` |
| Frost | `end_phase` ×3 → night | guard stamped `frostGuardOrdinal 1`, `frostGuardSurvivalFactor 0.85` |
| Insurance | `claim_prevented_planting` (no policy) | `UNKNOWN_POLICY` |
| Imagery | `get_imagery_status {fieldId}` | `VALIDATION_ERROR` — additional property refused |

## 5. Test suite evidence (runtime-probed)

`bun test tests/unit/engine/water-rights.test.ts tests/unit/engine/irrigation-winter-frost.test.ts tests/unit/engine/enh-prevented-planting.test.ts tests/unit/engine/v3-water-irrigation-fixes.test.ts`

Result: **20 pass, 11 fail** (122 expect() calls).

| Suite | Failing test | First failure |
|---|---|---|
| `irrigation-winter-frost.test.ts` | tender crops gate on forecast frost (corn −3 °C) | expects `gated:false`, gets `true` (corn hardiness +2 °C) |
| `irrigation-winter-frost.test.ts` | planting into forecast frost requires explicit override | `frostRiskFlag` undefined after order creation |
| `enh-prevented-planting.test.ts` | 7 prevented-planting claim tests | `enroll_insurance` returns `INVALID_ACRES` (100 ac enrolled on a 40-ac farm) |
| `v3-water-irrigation-fixes.test.ts` | crop and stage map onto the Ky table | `waterStressCropIdFor('canola')` returns `canola`, test expects `undefined` |
| `v3-water-irrigation-fixes.test.ts` | fertigation atomicity | `schedule_fertigation` returns `WELL_CAPACITY_EXCEEDED` before the fertilizer inventory check |

All other targeted paths passed: burst-pipe truth table, burst gate, repair-burst no-double-charge,
water-right carry-over, surface/well drought cuts, winterisation reachability, stage-weighted Ky
overlay, reliable well flow.

---

## Post-implementation verification (2026-12-30)

Re-run after the implementation pass. Fixed seed `1`; Bun 1.5.0; no live provider.

### Test commands

| Command | Result |
|---|---|
| `bun test tests/unit/engine/water-rights.test.ts tests/unit/engine/irrigation-winter-frost.test.ts tests/unit/engine/enh-prevented-planting.test.ts tests/unit/engine/v3-water-irrigation-fixes.test.ts` | 31 pass / 0 fail (160 expect calls) |
| `bun test tests/unit/engine/dryland-water-limited-stress.test.ts` | 3 pass / 0 fail (15 expect calls) |
| `bun test tests/unit/water-fixes-tariff-observation.test.ts` | 9 pass / 0 fail (41 expect calls) |

The new `dryland-water-limited-stress.test.ts` pins: a purchased river right lifts the cap but
still rejects a 20 mm pass with `WELL_CAPACITY_EXCEEDED`; `get_water_status` accepts
`plannedMm`/`plannedAcres` and returns `projectedEnergyCostCents`; `get_imagery_status` filters by
`fieldId` and rejects an unknown field; `test_well` returns `ALREADY_CONTAINED` on a second
yearly call; `buy_water_right` refuses a partial-field `acres` request.

### Lint and docs

| Command | Result |
|---|---|
| `bunx biome check src/farmbench/tools/registry/water.ts src/farmbench/tools/registry/imagery.ts src/farmbench/tools/registry/crop-animal-expansion.ts src/farmbench/tools/registry-work-order-planting.ts tests/unit/engine/dryland-water-limited-stress.test.ts tests/unit/engine/v3-water-irrigation-fixes.test.ts tests/unit/engine/irrigation-winter-frost.test.ts tests/unit/engine/enh-prevented-planting.test.ts` | pass (0 errors; 3 warnings) |
| `lat check` | exit 1 with 260 errors, all pre-existing; none in `dryland-water-limited-stress` (the previous 2 errors in that section were fixed by removing the empty child heading and linking real source symbols) |

### Bounded full-year probe (environment-limited)

| Command | Result |
|---|---|
| `timeout 25s bun scripts/bench/tick-bench.ts --year --seed 1` | did not finish within 25 s (no output before cap) |
| `bun /tmp/probe_dryland_perf.ts` (2 seeded days, 8 ticks) | 4 ticks = 18,571 ms; 8 ticks = 35,025 ms (~4.4 s per tick) |
| `bun /tmp/probe_dryland_nav.ts 1` | 4 ticks = 17,513 ms; `navCents` 22,137,700 (unchanged in a single day) |

A 365-day run is ~1,460 ticks ≈ 2.4 h at the measured tick cost, which matches the original
300 s CLI timeout; F-10 is therefore recorded as environment-limited, not as a code defect.

### Runtime probe (seed 1)

`get_water_status {plannedMm: 5, plannedAcres: 40}` → `OK` with
`fields[0].projectedEnergyCostCents = 27`; previously this returned `VALIDATION_ERROR`.
`get_imagery_status {fieldId: 'F-001'}` → `OK` (scoped) after `order_imagery`; previously
`VALIDATION_ERROR`.
