# Stage 9: Interaction with the enterprise it serves

**Stage verdict: Partially functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `irrigate_field`, `get_field_status`, `get_water_status`, `hire_contractor` registered once |
| Reachable | PARTIAL | irrigation order needs water right/capacity/bound pivot; contractor fallback missing (PV-02) |
| Executed | PASS | completion routes to `applyIrrigateCompletion` and persists water/electricity/event |
| Effective | PASS | `irrigationEvents` feed `etWaterQualityFactor` in the live agronomy yield path |
| Observable and recoverable | PASS | `fieldDecisionProjection`, water budget, `PIPE_BURST_ACTIVE`/`NO_WATER_RIGHT` codes with enabling tools |
| Settled and durable | PASS | water events/soil/rights persist; field water bounded by invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed water-stress yield run executed |

## Complete trace

- **Public tool/action and schema.** `irrigate_field {fieldId, mm, machine_id, operator, zoneId?}`; `get_field_status`, `get_water_status`, `get_observation` (read-only); `hire_contractor {service, fieldId, acres, ...}`.
- **Registration/availability.** `fieldWorkToolEntries` (irrigate 15.x, winterise 15.15), water/observability registries, `hireContractorToolEntry` (order 72). `hire_contractor` is additionally gated by `externalLaborAllowed` in `availableToolsForState`.
- **Handler/engine mutation.** `assertIrrigationOrderGates` refuses failed well/pump, saturated soil (`SOIL_SATURATED`), bare field below wilting point (`BELOW_WILTING_POINT`), missing/expired right, over-allocation and well-capacity exceedance, and persists lazily-created water. `applyIrrigateCompletion` clamps depth to remaining right/well capacity, applies stage weight × pivot uniformity × setback × VRI, caps soil gain at `fieldCapacityMm`, records `wastedWaterMm`, posts electricity cost and appends `IrrigationEventState`.
- **Scheduler/Night caller.** `crop-completion.ts#applyFieldOperationCompletion` (~1769) dispatches `irrigate_field` effect to `applyIrrigateCompletion`. Daily agronomy (`agronomy.ts#createAgronomySystem`) reads `(state.water?.irrigationEvents ?? [])` for the field/crop-year and feeds `etWaterQualityFactor({irrigated, etActualMm, etPotentialMm, legacyWaterQuality: 1 - waterStress(soil)})`; when irrigation occurred and the crop has a Ky table, `etDeficitYieldFactor` is the live stress multiplier. The legacy `waterStressFactor` helper is explicitly advisory only (`agronomy.ts` ~199–204).
- **Persisted state/invariants.** `water.rights[].usedMl`, `wells`, `irrigationEvents`, `lastIrrigationDay/YearIndex`; `field.soil.waterMm`, `field.pivotUniformityPct`, `field.zones[].soilWaterMm`. Invariants require `usedMl ≤ annualLimitMl`, real field ids on events, and positive well capacity.
- **Observation/alert.** `fieldDecisionProjection`/`FieldWaterServiceObservation` publish source, flow, tariff, curtailment and pivot factor; `observe-alerts.ts#WATER_REJECTION_SENTENCES` maps codes; `w3-read-tools#irrigationWindowForField` and `profit-opportunities` surface timing levers; `PIPE_BURST_ACTIVE` maps to `repair_burst_pipe`.
- **Ledger/NAV settlement.** Pumping electricity posts at completion; a work order that fails a gate returns unchanged state and cannot mint yield because no `IrrigationEventState` is appended.

## Entity-specific checks

- No yield benefit appears from an order that never ran: the agronomy `irrigated` predicate requires a persisted `irrigationEvents` entry for the field and year; a proposed/cancelled/refused order writes none.
- Gating by field capacity and wilting point is source-verified in `checkIrrigationFeasibility` (~764–795); saturated fields are refused before any permit/well/energy accounting.
- **PV-02:** `hire_contractor` service set has no irrigation/custom-irrigation entry; when the pivot is `outOfService`, grounded, laid up or burst, there is no contractor fallback — only `repair_machine`/`repair_burst_pipe`/waiting.
- `servicePivot` (water-operations, 6,000¢) raises uniformity only and explicitly "does not winterise"; it is not a fallback for an out-of-service pivot.

## Findings

- PV-02 (High) — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
