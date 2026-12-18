# Stage 4: Decision reach

Verdict: **Fully functional (Pass)**. All evidence **source-verified**; no runtime probe. (The advice is genuinely actionable; its *value* is separately undermined by F-01.)

## Evidence matrix

| Gate | Evidence | Exact symbol / line | Class |
|---|---|---|---|
| Advice emits a bounded mm target | `sensorIrrigationAdvice` returns `advisedMm = clamp(0, MAX_ADVISED_IRRIGATION_MM=50, round(fieldCapacity*0.75 − observedMoistureMm))`, with `uncappedDeficitMm` and `confidencePct`. | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` :239–268; constants :39–46 | source-verified |
| Public tool surfaces advice | `schedule_irrigation` (order 146.5, domain `field_work`, phase `M/A/E`) calls the advice and passes `advice.advisedMm` into `createIrrigateWorkOrder`. | `tools/registry/crop-animal-expansion.ts#schedule_irrigation` :291–345 (call :312–317) | source-verified |
| Order passes the shared gates | `assertIrrigationOrderGates(state, created, context)` runs on the created order; if `NO_IRRIGATION_NEEDED` it returns early with the advice. | `crop-animal-expansion.ts#schedule_irrigation` :318–333; `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` :26–137 | source-verified |
| No-right gate | `checkIrrigationFeasibility` returns `NO_WATER_RIGHT` (or `WATER_RIGHT_EXPIRED`) when `ensureFieldWater` fails. | `engine/water-rights.ts#checkIrrigationFeasibility` :749–762; gate call `field-work-irrigation-gates.ts:64–78` | source-verified |
| Burst-pipe gate | The same `applyBurstFromField` gate is checked at order time (`PIPE_BURST_ACTIVE`) and at settlement; repair is `repair_burst_pipe`. | `water-rights.ts#checkIrrigationFeasibility` :731–748, `#pipeBurstIrrigationGate` :1179 | source-verified |
| Saturated gate | `SOIL_SATURATED` when `soil.waterMm ≥ fieldCapacityMm − 1e-9`; bare field below wilting point → `BELOW_WILTING_POINT`. | `water-rights.ts#checkIrrigationFeasibility` :764–796 | source-verified |
| Capacity / acreage gates | `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`; failed well/pump → `IRRIGATION_ASSET_FAILED` naming `repair_infrastructure_asset`. | `water-rights.ts#checkIrrigationFeasibility` :797–840; `field-work-irrigation-gates.ts` :40–60 | source-verified |
| Caller moisture is advisory | `WATER_CALLER_INPUT_HANDLING.moisture_reading_mm = 'advisory'` and `resolveWaterCallerInput` states caller moisture only informs `sensorIrrigationAdvice`; settlement reads persisted soil water. | `water-rights.ts#WATER_CALLER_INPUT_HANDLING` :1542–1551, `#resolveWaterCallerInput` :1568–1579 | source-verified |
| VRI factor bound | `vri_zone_factor` refused outside `0.5..1.5` or on unknown zone by `setVariableIrrigation`; `set_variable_irrigation` rejects malformed entries. | `water-rights.ts#resolveWaterCallerInput` :1580–1593; `variable-irrigation.ts#setVariableIrrigation` :136–165 | source-verified |
| Rejection codes registered | `NO_IRRIGATION_NEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `IRRIGATION_ASSET_FAILED`, `FIELD_IS_ENERGY_SITE` etc. in `tool-codes.ts`. | `tools/tool-codes.ts` :258/:361/:395/:516 | source-verified |

## Complete trace

- **Public action & schema:** `schedule_irrigation` (`fieldId`/`field_id`), domain `field_work`, phase `M/A/E`, order 146.5; `set_variable_irrigation` at order 146 sets per-zone factors; `irrigate_field` is the direct depth path.
- **Registration / availability:** single entries; `cropAnimalExpansionToolEntries` spread into `orderedTools` (`registry.ts:196`). `availableToolsForState` admits them in `M/A/E`.
- **Handler:** `schedule_irrigation` → advice → `createIrrigateWorkOrder(mm = advice.advisedMm)` → `assertIrrigationOrderGates` → persisted work order (or rejection). The order is a proposal/queued item resolved by the scheduler, not synchronous water.
- **Engine mutation:** work order creation; `assertIrrigationOrderGates` may persist `water: feasibility.water` and a `community_complaint` violation on repeat setback breach; no water/energy posts at order time.
- **Scheduler / Night caller:** the work order is progressed by `engine/scheduler/index.ts`, and on transition to `complete` `applyCropWorkOrderCompletion` dispatches `applyIrrigateCompletion` (`crop-completion.ts:1769–1770`).
- **Persisted state & invariants:** work-order `effectData.kind='irrigate_field'`, `mm`, `acres`; VRI factors on `field.variableIrrigation`; inventory/cash unchanged until settlement.
- **Observation / alert:** `advice` echoed in the tool result (`advisedMm`, `noiseMultiplier`, `confidencePct`); setback warnings and `setbackUnknown` surfaced; enabling tools named on gate refusals.
- **Ledger / NAV:** none at decision time; all money moves at settlement (Stage 5).
- **Rejection codes:** as above; all non-destructive (returned state unchanged on gate failure).

## Resolved since prior audit

- Decision reach has no historical open caveat in the matching audit; current source confirms the advice→order→gate path is live.

## Open findings touching this stage

- None at the gate level. F-01 (High) means an agent can bypass the need for the advice's noisy reading by reading exact moisture from `get_fields`/`get_observation` and calling `irrigate_field` directly; the gates still apply.
