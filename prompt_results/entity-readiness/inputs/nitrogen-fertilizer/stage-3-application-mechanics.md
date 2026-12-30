# Stage 3 — Application mechanics

Verify `fertilizerNutrientApplication` and `soil.ts#applyNutrients` move N into the soil pool with the uptake curve. The application must change real soil, seed or crop state with the published rate and units, not just a notice.

## Complete trace

| Element | Exact source |
|---|---|
| Public tool | `fertilise_field` — `src/farmbench/tools/registry/field-work.ts:598`, order 16, domain `field_work`, action `fertilize`, phase `M/A/E`, `inputSchema: schemaWithExtraArgs('fertilise_field','field_work',ZONE_SCOPE_PROPERTIES)` |
| Required args | `src/farmbench/tools/registry.ts:521` — `[field_id|fieldId]`, `[product_id|productId]`, `[rate_lb_ac|rateLbPerAc]` |
| Availability | `availableToolsForState` — no predicate/prerequisite; `isAgentAdmitted` true; one registry entry, no shadow registration |
| Boundary validation | `src/farmbench/runner/dispatcher.ts#invokeTool` (line 961) → `validateToolArgs` (`tool-validation.ts:252`) → `normalizeToolArgKeys` (`registry-types.ts:354`) |
| Booking handler | `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (line 1407) |
| Booking gates | field exists; catalog product is `fertilizer` & `lb` & `isFertilizerProductId`; rate finite > 0; `fertilizerMaxRateLbPerAcre` ceiling (`RATE_ABOVE_MAX`); top-dress cutoff (`TOP_DRESS_CUTOFF`); lot expiry (`EXPIRED_PRODUCT`); split-N staging; start/stop timing; inventory reservation (`INSUFFICIENT_INVENTORY`); fall-N gate (`FALL_N_GATED`) |
| Work order | `createOperationWorkOrder` (line 833) → `WorkOrderState` with `effectData: { kind: 'fertilize_soil', productId, rateLbPerAcre, nitrogenRetentionFactor? }`; `maybeActivateCropWorkOrder(..., { requireRunnable: true })` binds a machine/operator or queues (`QUEUED`) or rejects `NO_CAPABLE_EQUIPMENT` |
| Scheduler | `src/farmbench/engine/scheduler/index.ts#runScheduler` runs each tick; advances active orders; on `status === 'complete'` (line ~2600) calls `applyFieldOperationCompletion` then `applyCropWorkOrderCompletion` only when `!(deGated && deZoned)` (line 2679) |
| Completion (unzoned) | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (line 1743) → `applyFertilizerWorkOrder` (`crop-operations.ts:528`) |
| Completion (zoned — default) | `applyZoneDECommit` (`src/farmbench/engine/crop-zone-commit.ts:1089`), `case 'fertilize'` (line ~1735) → `applyFertilizerToZones` (`spatial-nutrients-spray-health.ts:528`) → `applyNutrientFlux` per zone |
| Rate → nutrient | `fertilizerNutrientApplication(productId, rateLbPerAcre, acres/field.acres, nitrogenRetention)` (whole-field, `crop-operations.ts:573`) or `fertilizerZoneApplication` (`spatial-nutrients-spray-health.ts:524` → `fertilizer.ts:50`) |
| Soil mutation | `soil.ts#applyNutrients` (line 690) → `applyNutrientFlux` (line 767): adds `nitrogenKgHa`, splits `nitrateNitrogenKgHa` / `ammoniumNitrogenKgHa` |
| Retention | `fertilizer.ts#nitrogenRetentionForApplication` (line 31) called from `crop-operations.ts#nitrogenRetentionEfficacyForOrder` (line 470): persisted factor × `splitNitrogenEfficacy` × `ureaIncorporationEfficacy` |
| Inventory consumption | whole-field: `consumeFertilizerInventory` (`crop-operations.ts:798`, `rate × order.acres`); zoned: `consumeFertilizer` (`crop-zone-commit.ts:2119`, `rate × order.zones?.find(...)?.acres ?? 1`) |
| Ledger | whole-field: `postLedgerEntry` debit `fertilizer` / credit `inventory` (`crop-operations.ts:595–613`); zoned: **none** (F-N2) |
| pH drift | whole-field: `acidificationPhDelta(rate × acres/field.acres)` (`crop-operations.ts:582–594`); zoned: **none** (F-N3) |
| Uptake curve | `crop-nutrients.ts#applyCropNutrientUptake` (line 189), called from `agronomy.ts:1465`; `nutrientDemandForGddInterval` (`nutrient-demand.ts:647`) uses the beta shape from `cropUptakeShapes` (line 405); sufficiency uses `nitrogenStressFactor` (`yield.ts:104`) and `burnFactorsForSoil` (`spatial-nutrients-spray-health.ts:259`) |
| Observation | `get_field_status` / `buildObservation` (`observe.ts:5509`) → `fieldDecisionProjection` (`observe-alerts.ts:3856`) `nutrientAdvice` with `soilNitrogenLbPerAcre`; `get_nutrient_status` (`observability.ts:2726`); `get_fertilizer_applications` (`observe.ts:721`) |
| Persistence | `fields[].soil` / `fields[].zoneSoils`, `inventory`, `ledger`, `workOrders` — all inside persisted `FarmState`; `assertStateInvariants` runs every tick (full hub) and on every dispatcher commit |

## Evidence matrix

| Claim | Exact symbol | File:line | Evidence class | Result |
|---|---|---|---|---|
| `fertilizerNutrientApplication` moves N with the retention factor | `fertilizerNutrientApplication` | `src/farmbench/engine/fertilizer.ts:50` | source-verified | PASS |
| `applyNutrients` mutates the real soil N pool | `applyNutrients`, `applyNutrientFlux` | `src/farmbench/engine/soil.ts:690`, `:767` | source-verified | PASS |
| Zoned path applies N per zone with the same retention | `applyFertilizerToZones`, `nitrogenRetentionEfficacyForOrder` | `src/farmbench/engine/spatial-nutrients-spray-health.ts:528`, `src/farmbench/engine/crop-zone-commit.ts:1846` | source-verified | PASS |
| Uptake is beta-curve shaped and stage-limited | `nutrientDemandForGddInterval`, `applyCropNutrientUptake` | `src/farmbench/engine/nutrient-demand.ts:647`, `src/farmbench/engine/crop-nutrients.ts:189` | source-verified | PASS |
| Whole-field inventory consumption equals rate × acres | `consumeFertilizerInventory` | `src/farmbench/engine/crop-operations.ts:798` | source-verified | PASS |
| **Zoned whole-field order consumes `rate × 1` per zone, not `rate × zone acres`** | `consumeFertilizer` | `src/farmbench/engine/crop-zone-commit.ts:2126` | source-verified | **FAIL (F-N1)** |
| **Zoned completion posts no `fertilizer` expense / `inventory` credit** | `applyZoneDECommit` fertilize branch | `src/farmbench/engine/crop-zone-commit.ts:1858–1878` | source-verified | **FAIL (F-N2)** |
| **Zoned completion skips `acidificationPhDelta`** | `applyFertilizerWorkOrder` vs `applyZoneDECommit` | `src/farmbench/engine/crop-operations.ts:583`, `crop-zone-commit.ts:1858` | source-verified | **FAIL (F-N3)** |
| Work order reservation invariant holds after booking | `assertWorkOrders` | `src/farmbench/engine/state/invariants.ts:1150–1170` | source-verified | PASS |
| Application survives the tick | `runTick` → `assertStateInvariants` | `src/farmbench/engine/tick.ts:83`, `:122`, `invariants.ts:256` | source-verified | PASS |

## Notes on the default path

`realism_v1` resolves `SPATIAL_DEFAULTS` with `zonesEnabled: true` (`src/farmbench/engine/run-config.ts:85`) and every opening field gets two strip zones (`scenario.ts:725`). A plain `fertilise_field` call without `zones`/`zoneId` produces a whole-field order (`resolveZoneRequest` returns no `zones`, `registry-work-order-zones.ts:206`). At completion the scheduler fans that order across the field zones via `applyZoneDECommit` (`scheduler/index.ts:2674–2682`) and skips `applyCropWorkOrderCompletion` (line 2679). Therefore F-N1/F-N2/F-N3 affect the default operational path, not just an edge case.

## Gate verdict

**Partially functional.** N does move into persisted soil and the uptake curve reads it, but on the default zoned path the inventory debit, ledger expense and pH drift do not match the applied rate.
