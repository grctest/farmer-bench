# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No runtime probe was executed and no live model provider was used.

## 1. Prompt anchor resolution

| Anchor (`src/...#symbol`) | File | Symbol | Exported | Non-test occurrences in `src/` | Live caller? | Evidence |
|---|---|---|---|---|---|---|
| `catalog/water.ts#loadWaterCatalog` | yes | yes | yes | 4 | yes (catalog loader) | source-verified |
| `catalog/water.ts#waterSourceReliableFlowLpm` | yes | yes | yes | 5 | yes (`get_water_status`, `buy_water_right`, `waterSourceDailyCapacityLpm`) | source-verified |
| `catalog/water.ts#waterSourceDroughtAvailability` | yes | yes | yes | 6 | yes (price, selection, capacity, `droughtAvailabilityForSource`) | source-verified |
| `catalog/water.ts#waterSourceCostCents` | yes | yes | yes | 5 | yes (selection, observation, status) | source-verified |
| `catalog/water.ts#selectWaterSource` | yes | yes | yes | 5 | yes (`get_water_status`, observation projection) | source-verified |
| `engine/water-rights.ts#acquireWaterRight` | yes | yes | yes | 3 | yes (`buy_water_right`) | source-verified |
| `engine/water-rights.ts#wellCapacityMm` | yes | yes | yes | 5 | yes (feasibility, settlement, status, observation) | source-verified |
| `engine/water-rights.ts#checkIrrigationFeasibility` | yes | yes | yes | 4 | yes (order gate, observation probe) | source-verified |
| `engine/water-rights.ts#irrigationVolumeLitres` | yes | yes | yes | 2 | yes (settlement, `irrigationEnergyKwh`) | source-verified |
| `engine/water-rights.ts#irrigationEnergyCostCents` | yes | yes | yes | 3 | yes (settlement, status projection) | source-verified |
| `engine/water-rights.ts#irrigationStageWeight` | yes | yes | yes | 2 | yes (settlement, window advice) | source-verified |
| `engine/water-rights.ts#irrigationWindowAdvice` | yes | yes | yes | 8 | yes (status, field status, observation, settlement keys) | source-verified |
| `engine/water-rights.ts#frostPlantingGate` | yes | yes | yes | 5 | yes (planting order, observation) | source-verified |
| `engine/water-rights.ts#frostProtectionOutcome` | yes | yes | yes | 3 | yes (`advanceWaterOpsNight`) | source-verified |
| `engine/water-rights.ts#winterisationStatus` | yes | yes | yes | 8 | yes (tools, Night, observation) | source-verified |
| `engine/water-rights.ts#burstPipeOutcome` | yes | yes | yes | 5 | yes (Night, charges, repair tool) | source-verified |
| `engine/water-rights.ts#BURST_PIPE_REPAIR_COST_CENTS` | yes | yes | yes | 6 | yes (Night charge, repair, winterisation status) | source-verified |
| `engine/water-rights.ts#fieldWaterSetbackCheck` | yes | yes | yes | 4 | yes (order gate, settlement) | source-verified |
| `engine/water-rights.ts#fieldWaterBudgetView` | yes | yes | yes | 2 | yes (`get_field_status`) — **live reader**, not advisory-dead | source-verified |
| `engine/water-rights.ts#frostGuardActiveOn` | yes | yes | yes | 4 | yes (water ops Night, observation) — **live reader** | source-verified |
| `engine/water-rights.ts#pipeBurstIrrigationGate` | yes | yes | yes | **1 (declaration only)** | **no** | source-verified |
| `engine/variable-irrigation.ts#setVariableIrrigation` | yes | yes | yes | 3 | yes (`set_variable_irrigation`) | source-verified |
| `engine/sensor-irrigation.ts#sensorIrrigationAdvice` | yes | yes | yes | 4 | yes (`schedule_irrigation`) | source-verified |
| `engine/water-operations.ts#advanceWaterOpsNight` | yes | yes | yes | 4 | yes (agronomy Night, labor Night) | source-verified |
| `tools/registry/water.ts#waterToolEntries` | yes | yes | yes | 3 | yes (registry assembly) | source-verified |
| `engine/tile-drainage.ts#tileDrainageForSoilWater` | yes | yes | yes | 4 | yes (`agronomy-field-weather`, drainage night) | source-verified |
| `engine/tick.ts#runTick` | yes | yes | yes | — | yes | source-verified |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 34 | yes | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 | yes | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 | yes | source-verified |
| `engine/weather.ts#cropCoefficient` | yes | yes | yes | 3 | yes (live yield water channel) | source-verified |
| `engine/water-rights.ts#fieldSetbackDistancesFromFeatures` | yes | yes | yes | 3 | yes (`set_field_setbacks`, gate) | source-verified |
| `engine/community.ts#waterSetbackGate` | yes | yes | yes | 3 | yes (community tool) | source-verified |
| `engine/agronomy.ts#etWaterQualityCounterfactual` | yes | yes | yes | 3 | yes (named settlement diagnostic) | source-verified |

Summary: 34 anchors checked, 0 missing files, 0 missing symbols, 0 unexported, **1 zero-caller
anchor** (`pipeBurstIrrigationGate`, IEW-07).

## 2. Advertised vs live helpers

| Helper | Live production caller | Result |
|---|---|---|
| `yield.ts#waterStressFactor` | none (exported, advisory only) | **confirmed advisory** — matches IEW-03 doc fix |
| `timing-curves.ts#lodgingLossFactor` | none (advisory, used by validity/tests) | confirmed advisory |
| `soil.ts#waterStress` | `agronomy.ts` (legacy water-quality channel) + `automation.ts` | live |
| `water-rights.ts#fieldWaterBudgetView` | `observability.ts` (get_field_status) | **live reader** (IEW-03 resolved) |
| `water-rights.ts#frostGuardActiveOn` | `water-operations.ts`, `observe-views.ts` | **live reader** (IEW-03 resolved) |
| `water-rights.ts#applyWinteriseCompletion` | `registry-work-orders.ts`, `crop-completion.ts` | **live** (doc-drift note confirmed) |
| `water-rights.ts#pipeBurstIrrigationGate` | none | dead wrapper; `applyBurstFromField` is the real gate (IEW-07) |
| `water-rights.ts#setDrainageOutlet` | `registry/water-operations.ts` | live (block/unblock via `setDrainageBlocked`) |
| `tile-drainage.ts#setOutletBlocked` | `water-operations.ts#setDrainageBlocked` | live |

## 3. `lat.md` references

Read in full (non-test): `lat.md/land-water.md`, `catalog-domains.md`, `weather.md`, `crops.md`,
`information-programs.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`,
`tool-plumbing.md`, plus root `README.md` and `CHANGELOG.md`. No unresolved `lat.md` path was cited by
the prompt. Documentation drift found: `pipeBurstIrrigationGate` is described as the physical gate but
has no caller (IEW-07).

## 4. Tool registration / surface checks (read-only metadata inspection)

`bun -e` was used once to project `inputSchema`/`validationInputSchema` property keys from
`TOOL_REGISTRY` (no dispatch, no state mutation, no provider). Results:

| Tool | Registered once | Phase | Domain | Provider schema keys (relevant) | Reachable |
|---|---|---|---|---|---|
| `get_water_status` | yes | `*` | water | `cursor,days,from_day,limit,mode,to_day,year_index,zone_id` — **no `plannedMm`, no `plannedAcres`** | yes (read-only) |
| `buy_water_right` | yes | `M/A/E` | water | `fieldId,field_id,sourceId,source_id,source,years,acres,allowCapacityRegression,...` | yes |
| `test_well` | yes | `M/A/E` | water | `wellId,well_id,fieldId,field_id` | yes |
| `set_field_setbacks` | yes | `M/A/E` | water | domain-wide closed validation schema | yes |
| `irrigate_field` | yes | `M/A/E` | field_work | `mm,depthMm,depth_mm,fieldId,zoneId,zones,uniformityPct,growthStage,machine_id,operator,...` | yes |
| `winterise_irrigation` | yes | `M/A/E` | field_work | `field_id` (+ `machine_id,operator_id`) | yes |
| `inspect_pivot` | yes | `*` | field_work | `fieldId,field_id,uniformityPct,uniformity_pct,service` | yes |
| `manage_water_ops` | yes | `M/A/E` | water | `action,verb,fieldId,herdId,mode,targetDay,forecastMinC,...` | yes |
| `schedule_irrigation` | yes | `M/A/E` | field_work | `fieldId,field_id,mm` | yes |
| `set_variable_irrigation` | yes | `M/A/E` | field_work | `fieldId,field_id,rates,VRI,vri` | yes |
| `schedule_fertigation` | yes | `M/A/E` | field_work | `fieldId,mm,productId,rateLbPerAcre` | yes |
| `get_winterisation_status` | yes | `*` | operations | read-only | yes |
| `repair_burst_pipe` | yes | `M/A/E` | operations | `fieldId,field_id` | yes |
| `get_drainage_status` | yes | `*` | operations | `fieldId,field_id` | yes |
| `repair_tile` | yes | `M/A/E` | operations | `fieldId,field_id` | yes |

All are `additionalProperties:false` at validation time. No duplicate tool name exists (the registry
throws on duplicate names at module load, `tools/registry.ts#TOOL_BY_NAME`).

## 5. What was not verified

- No fixed-seed 365-day dispatcher run, so business-end behaviour (order activation → completion →
  ledger → year boundary) is **source-verified, not runtime-probed**.
- Entity profitability and yield response were not simulated.

---

# Implementation verification (current)

Run after the fixes against the shared working tree. All commands were scoped (no full-suite run, no
golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/water-irrigation-window-and-energy.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/water-rights.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/water-fixes-tariff-observation.test.ts tests/unit/water-fixes-drought-acquisition.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/entity-readiness/water-domestic-well.test.ts tests/unit/entity-readiness/water-frost-and-winterisation.test.ts` | 20 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-irrigation-water-rights-farmer.test.ts -t "IRR-10"` | 1 pass, 0 fail |
| `bun test tests/unit/engine/enh-slice-10.test.ts` (stage-weight cases) | stage-weight tests pass; 5 unrelated pivot-service expectations fail from a concurrent worker's change |
| `bunx biome check src/farmbench/engine/water-rights.ts src/farmbench/engine/observe-alerts.ts src/farmbench/tools/registry/water.ts src/farmbench/tools/registry/field-work-irrigation-gates.ts tests/unit/entity-readiness/water-irrigation-window-and-energy.test.ts` | no errors (warnings only) |
| `bun run lat check` | 335 pre-existing repo-wide errors; no new error from `land-water.md` edits (pre-existing broken `FROST_CROP_HARDINESS_C` link and long paragraph remain) |

Provider-schema projection (read-only `bun -e` over `TOOL_REGISTRY`):
`get_water_status` now exposes `plannedMm`, `planned_acres`, `plannedAcres`; `buy_water_right` no
longer exposes `acres`.

Notes on shared-tree test noise: `enh-slice-10b.test.ts`, `crop-identity-water-depth.test.ts`,
`agent-readiness-v6-…` (IRR-01/IRR-07), `final-assets-water.test.ts`, and `v3-water-irrigation-fixes.test.ts`
have failures in other workers' in-progress areas; none touch this report's edited lines.
