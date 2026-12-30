# Stage 4 — Tending

**Scope:** scouting, pest/disease pressure, label and REI gates, weather windows,
`manage_water_ops`, `set_tillage_system`, `terminate_crop`, cover crops/rotation and soil
amendments; each accepted operation must change soil/crop state and blocked work must remain
recoverable.

**Frame:** `realism_v1`, `standard`, 365 days; no probe.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Scouting / pest threshold | `scout_field` (`fieldId`, optional `zoneId`) | `fieldWorkToolEntries` order 17.5, phase `*` | inline `invoke` | reads `pestPressureComponents`, zone seedbank/pest levels; returns threshold advice, cost-ordered weed ladder | direct action (no work order) | no mutation; no seedbank write | `NO_CROP`, `ZONE_NOT_FOUND`; advisory threshold and resistance advice | no charge | `tools/registry/field-work.ts#fieldWorkToolEntries`; `engine/agronomy.ts#pestPressureComponents`; `application-constraints.ts` | source-verified |
| Spray label/REI gates | `spray_field`; `get_crop_protection_label` | `fieldWorkToolEntries` order 15 phase `M/A/E`; `w3ReadToolEntries` phase `*` | `sprayThresholdBlock`, `applySprayLabelChecks` | blocks active PHI/REI/plant-back/buffer; strict mode adds stage/pollinator/wind/drift/rainfast/inversion | scheduler binds; completion `applySprayWorkOrder` | spray record + `field` spray residues; `spray.field` PHI/REI stamps | `PRECONDITION_FAILED`/`LABEL_VIOLATION`, `DUPLICATE_SPRAY`, `SCOUT_REQUIRED` with `enablingTool: scout_field` | crop_protection debit in completion | `tools/work-order-label-checks.ts#applySprayLabelChecks`; `engine/application-constraints.ts`; `engine/crop-operations.ts#applySprayWorkOrder` | source-verified |
| Weather windows | `spray_field`/`harvest_field`/`plant_field` gates; `get_weather_forecast`; `get_field_microclimate` | phase via tool entries; read tools phase `*` | `workWindowBlock`, `harvestFrostOutcome`, `plantingFrostAssessment` | reads `advanceWorkWindowNight` state + seeded weather; refuses untrafficable/frost/rain | Night `advanceWorkWindowNight` writes cached window; scheduler re-checks at dispatch | `state.extendedSystems.workWindows`, `field.trafficable`, `frostRiskFlag` | `FIELD_NOT_TRAFFICABLE`, `FROST_RISK`, `STOP_RULE_BREACHED` | none (advisory) | `work-windows.ts`; `harvest-gates.ts`; `engine/weather.ts` | source-verified |
| Water operations | `manage_water_ops` (`action`/`verb`: frost, trough, heater, pivot, winterise, outlet, block/unblock, status) | `waterOpsToolEntries` order 105.1, phase `M/A/E` | `waterOpsToolEntries` switch | `armFrostProtection`, `servicePivot`, winterise, `setDrainageOutlet`; frost resolves at Night | `advanceWaterOpsNight` (shared night pass) | field water-op stamps; `drainageOutletBlocked`; winterise day | alerts from `waterOpsAlerts` | frost arm 18,000c, pivot service 6,000c, etc. | `tools/registry/water-operations.ts#waterOpsToolEntries`; `engine/water-operations.ts` | source-verified |
| Tillage strategy | `set_tillage_system` (`fieldId`, `tillageSystem`/`system`: no_till, strip_till, reduced, conventional, ridge) | `fieldWorkToolEntries` order 24.5, phase `M/A/E` | inline | writes `field.tillageSystem` only | read by till/planting/fuel settlement | persisted enum on field; validation in `isTillageSystem` | `UNKNOWN_FIELD`, `VALIDATION_ERROR` | none (influences later till fuel/residue) | `field-work.ts#fieldWorkToolEntries` | source-verified |
| Terminate / cover | `terminate_crop` (`field_id`, machine/operator) | `fieldWorkToolEntries` order 15.2, phase `M/A/E` | `createTerminateWorkOrder` | `createOperationWorkOrder`; `terminationAllowedForStand` refuses healthy non-cover; cover biomass N credit and residue fate | scheduler advance; `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion` clears stand | field stand cleared; `soil` N credit, compaction relief; residue record | `NOT_A_COVER`, `FIELD_CROP_WORK_PENDING`; `applyCropWorkOrderCompletion` terminal branch | no direct charge; N credit persists into soil | `registry-work-orders.ts#createTerminateWorkOrder`; `crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Cover crops / rotation | `plant_intercrop`, `terminate_intercrop`, `get_intercrop_status` (optional); harvest history | `intercroppingToolEntries`, phases per entry | engine `plantIntercrop`/`terminateIntercrop` | competition factor, N credit, residue; field-history rotation penalty and legs | agronomy tick reads rotation history | `field.fieldHistory` bounded 4 seasons; `field.intercrop` | rotation advice / rotation penalty at harvest | N credit in soil; `soilServiceCreditCents` in scoring | `engine/intercropping.ts`; `engine/field-history.ts#rotationAcceptance` | source-verified |
| Soil amendments | `apply_soil_amendment`, `get_amendment_status` | `soilAmendmentToolEntries` order 24.95/24.96, phase `M/A/E`/`*` | `applySoilAmendment` | records dated amendment; slow-release uptake/water/N credit | agronomy reads `amendmentUptakeFactor` | `field.amendments` bounded; ledger | `UNKNOWN_PRODUCT`, `UNKNOWN_FIELD`; `get_amendment_status` readout | `fertilizer` account debit | `tools/registry/soil-amendments.ts#soilAmendmentToolEntries`; `engine/soil-amendments.ts` | source-verified |
| Nutrient settling | `fertilise_field`/cover termination → soil | as stage 3 | `applyFertilizerWorkOrder`, `settleCropNutrientsAtHarvest` | `applyCropNutrientUptake` (Liebig, burn, fruit-set), `applyNutrientFlux`, `nutrientMassBalance` | agronomy per tick | `field.soil` nutrient pools; `cropStand.soilNutrientUptakeKgHa` | soil test / `get_field_status` readouts | no money; yield effect at harvest | `engine/crop-nutrients.ts`; `engine/soil.ts` | source-verified |

## Trace

1. **Exposed.** Each tending capability has one registry entry and a closed schema. The
   water-ops tool is a single switch over seven actions; `scout_field` and `soil_test` are
   direct (not scheduler) actions. `get_crop_protection_label` publishes the label table
   (rate, PHI, REI, plant-back, buffer).
2. **Reachable.** `scout_field` works from any phase and needs only a field with a stand;
   `spray_field` can be booked without a separate scouting read only when the crop has no
   pest profile (`sprayThresholdBlock`); otherwise it refuses with `ENABLING_TOOL_REQUIRED`
   tagged `SCOUT_REQUIRED` and `enablingTool: scout_field`. All gates derive from persisted
   field state, not caller labels.
3. **Executed.** `applySprayWorkOrder` validates product ids against the label register and
   applies efficacy (hygiene, drift, over-application, resistance); `applyFertilizerWorkOrder`
   applies `splitNitrogenEfficacy`, `ureaIncorporationEfficacy`, fall-anhydrous restrictions
   and rate ceiling refusal; `applyLimeWorkOrder` applies pH correction and the staleness
   clock; `applyIrrigateCompletion` applies depth from rights and soil; `terminate`/cover
   completion clears the stand and credits N.
4. **Effective.** Nutrient uptake and export settle against persisted soil pools
   (`settleCropNutrientsAtHarvest` capped by available pool); cover termination banks
   catalog N credit and residue; rotation history feeds `rotationPenaltyForFieldZone` and
   `soilMemoryYieldFactor`; `scout_field` returns a provisional threshold and does not write
   seedbank; amendments change uptake/water/N factors.
5. **Observable and recoverable.** Blocked work returns structured codes with enabled
   next tools; a refused spray or fertilizer booking creates no order and consumes no
   chemistry. `get_field_status` exposes weed risk, prescriptions pending after a precision
   soil test and `enablingTool` hints; `get_amendment_status` and `get_crop_guide` surface
   remaining concerns.
6. **Settled and durable.** Soil nutrient pools and amendments persist across ticks; the
   nutrient mass-balance invariant is checked in `assertStateInvariants`; rotation history is
   bounded to four seasons.
7. **Repeatable.** A second season repeats scouting, spraying, termination and cover
   credits; `field-history` state is bounded and deduped by crop-year.

**Defects relevant to this stage:** `sell_grain`, `sign_forward_contract`, `reschedule` and
`dry_batch` dead enabling hints appear in adjacent crop/harvest messaging (CRO-08). The
crops-only driver cannot reach tending because its opening state throws a grid `RangeError`
(CRO-05). `set_tillage_system` is a persisted strategy label rather than a soil-changing
operation by itself (it affects later till/plant settlement), which is consistent with the
documented design but worth noting to an agent.

**Stage verdict:** exposed, reachable, executed, effective, durable by source review, subject
to CRO-05. Evidence: `source-verified`; no runtime probe.
