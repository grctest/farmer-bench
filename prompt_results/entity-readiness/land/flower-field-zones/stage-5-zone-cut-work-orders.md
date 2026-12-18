# Stage 5 — Zone-scoped cut work orders

**Verdict: Fully functional** (source-verified) for work-order creation, cutter binding and activation, with the cooler-gate gap tracked as FFZ-01 (High) and the dead worker-specialty op as FFZ-05 (Low).

## Gates

| Gate | Result |
|---|---|
| Exposed | `harvest_field` accepts `zoneId`/`zones[]`; `activate_work_order`, `get_work_orders`, `get_zone_detail` exposed. |
| Reachable | `parseZoneScope` + `planHarvestFanout` refuse unknown/not-mature/failed/PHI-blocked zones with specific codes; `get_zone_detail` is the enabling tool for unknown zone ids. |
| Executed | Zoned bookings build a `harvest` work order via `createOperationWorkOrder`, activate immediately when runnable (`requireRunnable: true`) or return `QUEUED`. |
| Effective | On completion, `applyZoneDECommit` calls `harvestZone` per zone; equipment capability binds a flower-scoped cutter or refuses `IMPLEMENT_INCOMPATIBLE`. |
| Observable/recoverable | `zoneResults` outcome lines, `mixedFieldNotice` for whole-field skips, enabling tools (`configure_machine`, `get_zone_detail`). |
| Settled/durable | Work order persists `zones`, `effectData`, status; cut labour posted per `field:zone`. |
| Repeatable | Replaying a completed zone commit is a no-op (`commit-bit-first`, active-stand short-circuit). |

## Evidence matrix

| Claim | Exact symbol | Class |
|---|---|---|
| Cut op in vocabulary | `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` line 94 (`cut_flowers`); actual bookings use `'harvest'` at `registry-work-order-harvest.ts:931–936` → FFZ-05 | source-verified |
| Flower cutter specialty mapping | `scheduler/index.ts#SPECIALTY_FOR_OPERATION` line 265 (`cut_flowers:'flower_cutter'`) | source-verified |
| Real cutter binding is equipment-side | `scheduler/machine-capability.ts:861–899` (`flowerHarvestHeaderAllowed`, `flowerCutterBound`, `IMPLEMENT_INCOMPATIBLE`, `configure_machine`) | source-verified |
| Fan-out and per-zone refusal | `zone-fanout.ts#planHarvestFanout` (269–344), `headlineSkips` | source-verified |
| Scope aliases | `zone-fanout.ts#parseZoneScope` (82–120) | source-verified |
| Bloom/window gate | `flower-contract.ts#flowerHarvestReady` (130–142) shared by `isZoneHarvestReady` (crop-zones.ts ~889–940) and `flowerStandHarvestReady` (phenology.ts) | source-verified |
| Queued activation path | `registry-work-order-harvest.ts:938–941` (`maybeActivateCropWorkOrder`, `QUEUED`), `registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| No cooler gate at completion | `crop-zone-commit.ts#applyZoneDECommit` harvest case has no `flowerCoolingGate` vs `crop-completion.ts:1459` → FFZ-01 | source-verified |

## Complete trace

- **Public tool/action + schema:** `harvest_field` mutation tool; optional `acres` must match eligible zone acres within `ZONE_ACRES_TOLERANCE`, otherwise `VALIDATION_ERROR` with `enablingTool: 'get_zone_detail'`.
- **Registration/availability:** `fieldWorkToolEntries` order 18; zoned path selected whenever `field.zones` is non-empty (`registry-work-order-harvest.ts:260–263`).
- **Handler:** `createZonedHarvestWorkOrder` (675–979): trafficability gate, scope parse, fan-out, pending-order check, header/frost gates, `effectData.kind: 'harvest_crop'`, `createOperationWorkOrder(..., 'harvest', ...)`, `maybeActivateCropWorkOrder`.
- **Engine mutation:** D/E completion maps each booked zone through `harvestZone` and writes zones, inventories, harvest log and cut labour.
- **Scheduler/Night:** dispatch binds qualified operator and flower-scoped cutter; queued orders activate via `activate_work_order` when capacity/qualification is available.
- **Persisted state/invariants:** `workOrders[].operation='harvest'`, `zones[]`, `effectData`, `status`; worker specialty `flower_cutter` mapping is inert for these orders.
- **Observation/alert:** `zoneResults`, `mixedFieldNotice`, `FROST_RISK`, `FIELD_CROP_WORK_PENDING`.
- **Ledger/NAV:** cut labour posted through `postFlowerCutLabour` with `field:zone` scope (`crop-zone-commit.ts#settleZoneFlowerCutLabour`).
- **Exact source symbols:** `zone-fanout.ts#parseZoneScope/#planHarvestFanout`, `registry-work-order-harvest.ts#createZonedHarvestWorkOrder`, `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, `scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `machine-capability.ts#machineCapabilityVerdict`.
- **Evidence class:** source-verified. Queue activation success not runtime-probed.
