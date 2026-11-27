# Stage 4: Treatment — ipm-scout-farmer

## Stage verdict

Partially functional (booking/activation/settlement real; advice parity gap — source-verified)

## Scope

`spray_field` followed by `activate_work_order`: inventory/rate units, applicator/WPS gates, label constraints, setup/coverage efficacy, under-dose resistance, completion settlement and rejection recovery.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `spray_field` (`field-work`, M/A/E) and `activate_work_order` (`scheduler`, M/A/E) — registered entries | source-verified |
| Provider schema / fallback / aliases | Fallback keys expose `productId`, `rateLPerAc`, `machineId`, `operator`, `nozzleId`, `tankMixIds`, `uncleanOverride` | source-verified |
| Dispatcher validation | Dispatcher phase/schema/certification/id gates; `sprayThresholdBlock` rejects below-threshold or high-resistance bookings | source-verified |
| Handler | `createSprayWorkOrder` → `applySprayLabelChecks`; `activateOperationWorkOrder` binds qualified resources | source-verified |
| Engine mutation | `applySprayWorkOrder` consumes inventory, writes residue/REI and applies `sprayCoverageEfficacy`/`sprayEfficacyMultiplier` | source-verified |
| Scheduler / Night caller | Scheduler `runScheduler` advances and completes the bound order at Night | source-verified |
| Persisted state / invariants | Work-order effectData and inventory lots bounded by `assertStateInvariants` | source-verified |
| Observation / alert | `buildObservation` exposes proposed/queued orders with `activate_work_order` enabling tools | source-verified |
| Ledger / NAV / scoring | Inventory and crop-quality effects post once; `fieldPestQuality` reaches harvest grade and sale cash | source-verified |

## Positive path

An above-threshold spray books with a product/rate, activates with a certified operator, consumes inventory once and improves field pest quality at completion.

## Negative / guard path

A below-threshold scout record returns `BELOW_ACTION_THRESHOLD`; unknown product returns `UNKNOWN_PRODUCT`; a failed activation leaves the order proposed with inventory untouched.

## Exact source citations

- src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder
- src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks
- src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder
- src/farmbench/engine/crop-operations.ts#applySprayWorkOrder

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **H-40-1 (High)** — Threshold advice parity affects which sprays are bookable.
