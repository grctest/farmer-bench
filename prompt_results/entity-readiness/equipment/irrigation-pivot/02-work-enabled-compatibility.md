# 02 — Work enabled and compatibility

## Scope

The pivot carries `irrigate_run` and `winterise_irrigation`; `configure_machine` binds it to one installed field; an irrigation order names that field; an `irrigate_run` completion changes the field water balance through the crop decision path; a pivot installed on field A cannot irrigate field B without an explicit reinstallation.

## Evidence matrix

| Trace element | Exact source | Evidence |
|---|---|---|
| Capabilities | `src/farmbench/catalog/data/equipment.json` `capabilities: ["irrigate_run","winterise_irrigation"]` | source-verified |
| Order creation | `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder` (`irrigate_field`, order 15.1, phase `M/A/E`): validates `mm ∈ (0,100]`, `acres ≤ field.acres`, zone scope, `uniformityPct ∈ [0,100]`, builds `effectData.kind = 'irrigate_field'` | source-verified |
| Activation | `maybeActivateCropWorkOrder(..., { requireRunnable: true })` → `activateCropWorkOrderCore` binds machine/operator or refuses; a `proposed` no-op order is not allowed for irrigation | source-verified |
| Field capability gate | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`: for `irrigate_run`/`winterise_irrigation`, a bound catalog machine that lacks the operation in `capabilities` is refused with `IMPLEMENT_INCOMPATIBLE` (a tractor cannot do it) | source-verified |
| Installed-field gate | same function: `machine.installedFieldId !== undefined && order.fieldId !== machine.installedFieldId` → `{ code: 'WRONG_FIELD', enablingTool: 'configure_machine' }` | source-verified |
| Configure binding | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (phase `M/A/E`): validates `fieldId` exists in `state.fields`, stamps `machine.installedFieldId`, validates `applicationRateMmPerHour ∈ [0,100]`, stamps it | source-verified |
| Install invariant | `src/farmbench/engine/state/invariants.ts#assertMachineInstallSeam` rejects an unknown `installedFieldId` and a negative/non-finite rate on post-invoke state | source-verified |
| Water balance mutation (field) | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`: `retainedMm = clamp(fieldCapacity, water + effectiveMm) - water`, `wastedWaterMm = effectiveMm - retainedMm`, writes `field.soil.waterMm` (capped at field capacity), `water.irrigationEvents`, `water.rights[].usedMl` | source-verified |
| Water balance mutation (zones) | `src/farmbench/engine/crop-zone-commit.ts` `case 'irrigate_run'` (~line 1948): adds `mm` to `zoneSoils[zoneId].waterMm` and `saturation`; `settleVariableIrrigation` feeds `applyIrrigateCompletion` | source-verified |
| Yield linkage | `src/farmbench/engine/agronomy.ts#etWaterQualityFactor` → `etWaterQualityCounterfactual` → `src/farmbench/engine/yield.ts#etDeficitYieldFactor` over `WATER_STRESS_KY`; `irrigated` is derived from persisted `state.water.irrigationEvents` for the current year | source-verified |
| Winterise path | `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (`winterise_irrigation`, order 15.15, phase `M/A/E`) + `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion` | source-verified |
| Capacity units | `irrigate_field` uses `acres = field.acres` unless `zoneId(s)` scope; a single order is capped at field acres | source-verified |
| Observation | `src/farmbench/engine/observe.ts#FieldWaterServiceObservation`: flow, tariff, `nextRejectionCode` from a 1 mm probe of `checkIrrigationFeasibility`; sentences in `src/farmbench/engine/observe-alerts.ts#WATER_REJECTION_SENTENCES` | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts` validates the `irrigate_field`/`irrigate_run` and `winterise_irrigation` effect pairings; `invariants-foundation.ts` validates `winterisedYearIndex` dates and `pivotUniformityPct` range | source-verified |

## Gate results

| Gate | Result |
|---|---|
| Exposed | Pass — `irrigate_field`, `winterise_irrigation`, `configure_machine`, `inspect_pivot` each have one registry entry with full argument sets |
| Reachable | Pass — `field_work` is always active; `configure_machine` is `machinery` domain (active with the opening fleet) |
| Executed | Pass — handler validates and mutates persisted field/zone soil water; `requireRunnable` forbids a charged empty order |
| Effective | Pass for installed fields — completion delivers water (uniformity × stage × setback × variable-rate factors), capped at field capacity with `wastedWaterMm` recorded |
| Observable / recoverable | Pass — `WRONG_FIELD` names `configure_machine`; `SOIL_SATURATED`, `BELOW_WILTING_POINT`, `PIPE_BURST_ACTIVE`, `NO_WATER_RIGHT`, `WELL_CAPACITY_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WATER_RIGHT_ACREAGE_EXCEEDED` all carry actionable data |
| Settled / durable | Pass — soil water and `water.irrigationEvents` persist across tick/phase/year; used volume resets per crop year in `normalizeWater` |
| Repeatable | Pass — a second irrigation cycle works; the year rollover resets allocated megalitres and keeps `installedFieldId` |

## Findings in this stage

- **F-02 (Medium)** — installed-field binding is optional: `machineCapabilityVerdict` only checks `WRONG_FIELD` when `installedFieldId !== undefined`, so an uninstalled pivot can irrigate any field. See [findings-and-fixes.md](findings-and-fixes.md).
- **F-04 (Medium)** — `winterise_irrigation` is not bound to a delivered pivot (field-level stamp can exist without the asset). See [findings-and-fixes.md](findings-and-fixes.md).

## Stage outcome

**Partially functional** — the field-binding and water-balance loop is real; the install contract is optional and the winterisation path is not asset-bound.

**Evidence class:** source-verified. **Runtime:** not probed.
