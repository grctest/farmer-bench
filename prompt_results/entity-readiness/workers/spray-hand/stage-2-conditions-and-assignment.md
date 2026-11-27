# Stage 2 — Best and worst working conditions and assignment

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `spray_field` `src/farmbench/tools/registry/field-work.ts:118-136`; schema keys (188) in `src/farmbench/tools/input-schema-fallbacks.json` → `spray_field` include `fieldId/field_id, productId/product_id, rate/rateLPerAcre/rate_l_ac, machineId/machine_id, operatorId/operator_id, nozzleId, pressurePsi, boomHeightM, waterVolumeLPerAc, tankMixIds, bufferM, harvestDay, hoursSinceApplication, plantBackElapsedDays, distanceToSensitiveM, expiredStockOverride, uncleanOverride, zoneId/zones` | Schema admits every documented handler argument except `strict` (SH-13) | source-verified |
| Registration / availability predicate | `fieldWorkToolEntries` `field-work.ts`; name `spray_field`, domain `field_work`, phase `M/A/E`, no `available` predicate | Provider-visible in all interactive phases | source-verified |
| Handler | `spray_field` invoke `field-work.ts:126-135` → `sprayThresholdBlock` then `createSprayWorkOrder`; `createSprayWorkOrder` `src/farmbench/tools/registry-work-orders.ts:893-1204` | Real handler; inventory, product, rate, setup, hygiene and label checks run | source-verified |
| Engine mutation | `applySprayLabelChecks` `src/farmbench/tools/work-order-label-checks.ts:86-227` → `recordViolation`; `checkStandardSprayBlocks` `:425-441`; `createOperationWorkOrder` `registry-work-orders.ts:1148-1168` | Good/bad conditions change violation records and warnings, not a boolean "good day" gate | source-verified |
| Scheduler / Night caller | `runScheduler` `src/farmbench/engine/scheduler/index.ts:369-886`; `applySprayWorkOrder` `src/farmbench/engine/crop-operations.ts:867-904`; `applySprayDriftComplaints` `src/farmbench/engine/crop-interventions.ts:216-305` | Scheduler dispatches; settlement grades drift/efficacy | source-verified |
| Persisted state + invariants | `field.rei`, `field.plantBackUntilDay`, `field.sprayDamage`, `field.sprayRateByProduct` `src/farmbench/engine/crop-operations.ts:663-743`; `assertStateInvariants` `src/farmbench/engine/tick.ts:103` | Field state persists across ticks | source-verified |
| Observation / alert | `assessWorkWindow` `src/farmbench/engine/work-windows.ts:122-158`, `workWindowAlerts` `:221`; `observe-views.ts:1121,1422,2152`; `get_field_status`/`observability.ts:309` publishes `field.rei` | Wind/rain/smoke/lightning and REI are observable, but the work-window verdict is **not** read by `spray_field` (SH-06) | source-verified |
| Ledger / NAV settlement | `recordViolation` → nightly `compliancePenaltyCents` `src/farmbench/engine/compliance.ts:753-775`; chemical debit `crop-operations.ts` spray core; neighbour standing → NAV `src/farmbench/engine/scoring.ts:366-377` | Bad conditions become priced violations, deposit loss or NAV standing loss | source-verified |

## Full trace

- **Good conditions.** A labelled `crop_protection` product priced per L must be in inventory (`registry-work-orders.ts:904-923,1038-1066`); rate must be finite/positive (`:924-936`); acres ≤ field acres (`:958-969`); setup values bounded (`:998-1020`); compatible tank mix ≤4 (`:1021-1037`); changeover clean or explicitly overridden (`:937-951`). `sprayThresholdBlock` (`field-work.ts:128-131`) refuses a fresh below-threshold scout or extreme same-mode resistance.
- **Bad conditions.** High wind, bloom with foraging hives, downwind sensitive neighbour, inversion, rainfast, over-rate and stage cut-off are detected by `applicationViolationReasons` (`application-constraints.ts:1097+`) and recorded as `spray_*` violations with warnings by `applySprayLabelChecks` (`work-order-label-checks.ts:187-206`). They are **booked and priced**, not refused (SH-06); only PHI/REI/plant-back/buffer are in `BLOCKING_LABEL_REASONS` (`:240-241`), and those four depend on caller-supplied inputs (SH-01).
- **Assignment reads state before binding.** Crop stage/stock/certs/neighbour geometry are read in `applySprayLabelChecks`; machine capability in `machineCapabilityVerdict`; trafficability in `runScheduler` (`:549-565`). Worker fatigue/injury are rechecked at activation (`src/farmbench/tools/registry-work-order-activation.ts:194-252`) and in the scheduler (`:481-547`). Low skill (<0.5) blocks any hired operator (`scheduler/index.ts:263`).
- **Scheduler/Night.** `createSchedulerSystem` runs in canonical order with resources from `capacityResourcesForState`; Night weather/REI/stop-breach effects settle in `applySprayWorkOrder` and `machinery-system.ts#postCalibrationWaste` (stage 11).
- **Persistence/invariants.** REI, plant-back, sprayDamage, sprayRateByProduct and violations persist; `assertStateInvariants` validates REI dates (`invariants-foundation.ts:74-83`).
- **Observation/alert.** `buildObservation` exposes field REI, work windows and notices; `get_field_status` publishes `rei`. The agent cannot read `CROP_PROTECTION_LABELS` from a public tool (SH-07; corroborated by historical v4/F-02 and v4/F-03 as probe suggestions only).
- **Ledger/NAV.** Violations price at Night; drift complaints dock neighbour standing (`community.ts:355-372`) which is scored into NAV (`scoring.ts:366-377`); bloom-without-notice multiplies efficacy to 0.9 (`crop-operations.ts:620-630`).

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Single `spray_field` registration; schema complete |
| Reachable | Partial | Booking possible with stock/cash/machine; bad-condition gates are caller-driven (SH-01) |
| Executed | Pass | Dispatcher → handler → work order → scheduler → settlement |
| Effective | Partial | Efficacy/damage/violation changes are real; no hard rejection on wind/hive/neighbour |
| Observable | Partial | Weather/window/REI visible; label table and live gate inputs invisible (SH-07) |
| Settled | Pass | Violations, chemical cost and standing effects post/persist |
| Repeatable | Not re-probed | No dispatcher run authorized |

## Stage verdict

**Partially functional.** Good and bad conditions are both *modelled* and mostly consequential, but the assignment path penalises rather than refuses bad conditions, and the four advertised hard gates depend on caller-supplied numbers that default to absent.
