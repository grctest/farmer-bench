# Stage 4: Application — lime-ph-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`order_input` for lime, then `apply_lime` (`M/A/E`) with `field_id`/`fieldId`, rate aliases, optional `zoneId`/`zones`, `spreaderId`, machine/operator inputs; inventory reservation, queueing, `applyLimeWorkOrder` → `applyLime`, stale-season aging and the fixed class ceiling separate from `phQualityFactor`.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `apply_lime` in `fieldWorkToolEntries` (`M/A/E`, order 16.5) → `createLimeWorkOrder`; `order_input` in `inputsToolEntries` (`M/A/E`) | source-verified |
| Provider schema / fallback / aliases | Closed schema admits `tonsPerAcre`/`rateTonsPerAcre`/`rate_t_ac`/`tons_per_acre`, `spreaderId`, `zoneId`/`zones`, `incorporationPlanned` | source-verified |
| Dispatcher validation | Rate `(0,10] t/ac`, zone acres, product category `soil_amendment` unit `t`, night mutation refusal | source-verified |
| Handler | `createLimeWorkOrder` validates product/rate/zones, reserves inventory, checks spreader capability when an id is given, books `lime_soil` and activates or queues | source-verified |
| Engine mutation | `applyLimeWorkOrder` debits lime lots once, calls `applyLime` (partial credit when `incorporationPlanned === false`), writes `field.lime` status and posts a ledger entry | source-verified |
| Scheduler / Night caller | `runScheduler` promotes a queued lime order; settlement on work-order completion | source-verified |
| Persisted state / invariants | `field.soil.ph`, `field.lime`, inventory, ledger persist; `assertSoilState` and `assertStateInvariants` hold | source-verified |
| Observation / alert | A warning `lime_spreader_unspecified:legacy_full_credit_provisional_pending_M9_09` is attached when no spreader is given | source-verified |
| Ledger / NAV / scoring | Inventory value posts to `fertilizer`/`inventory` once; pH effect changes sufficiency/yield downstream | source-verified |

## Positive path

With a lime-capable `spreaderId`, reserved tons and an incorporation plan, a booked order applies full `applyLime` credit, debits inventory once and records `lime.status='incorporated'`.

## Negative / guard path

`INSUFFICIENT_INVENTORY`, `CAPACITY_EXCEEDED`, `LIME_SPREADER_INCOMPATIBLE`, rate `VALIDATION_ERROR` and `FIELD_CROP_WORK_PENDING` are specific and non-destructive. **M-58-2:** omitting `spreaderId` bypasses the capability check and still applies full pH credit, with only a warning.

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries#apply_lime
- src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder
- src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder#maybeActivateCropWorkOrder
- src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder
- src/farmbench/engine/soil.ts#applyLime#phQualityFactor
- src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier#LIME_STALE_SEASONS

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-58-2 (Medium)** — spreader omission bypasses the lime-capability gate.
