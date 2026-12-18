# Stage 9 — Zone work-order slicing

**Verdict: Fully functional** [source-verified], with one naming-drift finding.

`zone-fanout.ts#parseZoneScope:82` accepts `scope:'all'`, `zoneId`, `zones`, `zone_ids` and returns `ZONE_NOT_FOUND` for unknown ids; whole-field verbs on a heterogeneous field are booked and fanned out with `mixedFieldNotice:148`, never refused, so partial passes are not silent. `planPlantFanout:192` and `planHarvestFanout:269` split by zone and are called from `registry-work-order-planting.ts:1851,1946,2236` and `registry-work-order-harvest.ts:688,700,946`. Spray zone binding is resolved by `registry-work-order-zones.ts#acresForZoneCreate:218` / `#resolveZoneRequest`, not by a symbol named `zoneSpray` (none exists in `src`). `checkZoneSprayBlocks` (`tools/work-order-label-checks.ts:329`) refuses on `BLOCKING_LABEL_REASONS` (`PHI`, `REI`, `PLANT_BACK`, `BUFFER`, plus `CROP_UNLABELED`) at `:250-257`; rate/wind/pollinator cuts stay advisory under the standard policy (`:259-276`). The handler returns `LABEL_VIOLATION` with per-zone blocks and the original state (`registry-work-orders.ts:2208-2229`).

## Evidence matrix

| Claim | Source symbol | Live caller / gate | Evidence class |
|---|---|---|---|
| Zone scope + fan-out | `zone-fanout.ts#parseZoneScope:82`, `#planPlantFanout:192`, `#planHarvestFanout:269`, `#mixedFieldNotice:148` | `registry-work-order-planting.ts:1851,1946,2236`; `registry-work-order-harvest.ts:688,700,946`; `registry-work-orders.ts:253,336,1935,2334` | source-verified |
| Zone acre resolution from persisted geometry | `registry-work-order-zones.ts#acresForZoneCreate:218`, `#resolveZoneRequest`, `numericFallback:210`, `#planForZoneRequest:240` | `registry-work-orders.ts:2037-2041` (spray), `planForZoneRequest` used by create paths | source-verified |
| Blocking vs advisory label cuts | `work-order-label-checks.ts#BLOCKING_LABEL_REASONS:250`, `#STRICT_BLOCKING_LABEL_REASONS:265`, `#isBlockingLabelReason:279`, `#checkZoneSprayBlocks:329` | `registry-work-orders.ts:2209-2229`; strict policy from `runConfig.labelPolicy` or explicit legal context (`:311-322`) | source-verified |
| Zonal order cannot silently become whole-field | `parseZoneScope` returns explicit zone ids; `resolveZoneRequest` echoes differing explicit acres as `ignoredArgs`; `checkZoneSprayBlocks` runs on the zoned branch only | `registry-work-orders.ts:2208` branch and `:2314-2323` response | source-verified |
| Observation of per-zone work | `realism/zone-observation.ts#zoneWorkOrderSlice:31` | `observe-views.ts:4861` adds `zoneId`, `zoneProgress`, `doneAcres` to order rows | source-verified |
| **`zoneSpray` named helper absent** | no exported symbol `zoneSpray` in `src/**/*.ts` | functionality delivered by `resolveZoneRequest`/`acresForZoneCreate` + `field.zoneSpray` state map (`field-state.ts:169`) + `applySprayToZones` | source-verified |

## Complete trace

- **Public tool + schema.** `create_planting_work_order`, `create_spray_work_order`, `create_harvest_work_order`, `create_terminate_work_order`, `activate_work_order`; zone keys `zoneId`/`zones`/`zone_ids`/`scope` accepted via `parseZoneScope`; `cellM` alias accepted in plan builder (`registry-work-order-zones.ts:262-265`). Declared schemas are canonicalized by `TOOL_REGISTRY` (`registry.ts:856-874`).
- **Registration + availability.** Work-order entries in `TOOL_REGISTRY`; `maybeActivateCropWorkOrder` binds chargeable work when `requireRunnable` is set, otherwise leaves proposals with `activate_work_order` hint (`lat.md/tool-plumbing.md#Per-operation work-order tools`); `activateOperationWorkOrder` re-derives capacity/capability and spray legal context (`tool-plumbing.md:49-51`).
- **Handler.** `registry-work-orders.ts:2037` `acresForZoneCreate`; `:2209` `checkZoneSprayBlocks`; `:2233` whole-field block check; `:2255` advisory label checks; fan-out notices from `mixedFieldNotice`.
- **Engine mutation.** Work orders persist `zoneId`/`zoneProgress` and bounded coverage; D/E completion applies exactly one zone via `committedZones` (`crop-zone-commit.ts:1-6`); spray logs persist in `field.zoneSpray`/`sprayRateByProduct`.
- **Scheduler/Night caller.** `scheduler/work-orders.ts#advanceWorkOrder` and `scheduler/zone-commit.ts#applyZoneCompletion`; Night `applySprayLabelChecks` inspection lottery; capacity/capability rechecked at activation.
- **Persisted state + invariants.** `WorkOrderState.zoneId/zoneProgress/coverage`, `FieldState.zoneSpray`; `assertCoverageInvariants` (`scheduler/work-orders.ts`) checks mask runs; `assertStateInvariants` on each state-changing tool.
- **Observation/alert.** `zoneWorkOrderSlice` in order rows; `LABEL_VIOLATION` block detail per zone; `mixedFieldNotice` headline.
- **Ledger/NAV.** Booking reserves inventory/cash; completion settles seed/chemical/harvest into lots and ledger once; blocked zone returns original state with no charge.
- **Exact source symbol set.** `zone-fanout.ts:82-320`; `registry-work-order-zones.ts:200-266`; `work-order-label-checks.ts:242-429,493`; `registry-work-orders.ts:2037-2041,2180-2323`; `registry-work-order-planting.ts:1851-1946,2236`; `registry-work-order-harvest.ts:688-946`; `realism/zone-observation.ts:23-41`; `observe-views.ts:4861`.

**Finding ZONE-D (Low):** the prompt's `zoneSpray` symbol does not exist; document the actual binding path (`acresForZoneCreate`/`resolveZoneRequest`) or add a named wrapper. See `findings-and-fixes.md`.
