# 10 — Observation and recovery

**Verdict:** Partially functional (source-verified): the observation shows load, setpoints, condition and next tool, but omits nights-held and misreports asset failure.

## Evidence matrix

| Gate | Detail | Symbol / file | Class |
|---|---|---|---|
| Cooler view | `observation.flowerCooler[]` with structureId, assetId, conditionPct, failed, capacityBunches, heldBunches, remainingBunches, holdingTempC, holdingRhPct, spoilageFactor, enablingTool | `observe.ts` (5554-5575, spread into the observation at 6028) | source-verified |
| Lot view | `get_storage_status.flowerLots[]` with grade, remaining/initial vase life, turgor, damage, holdingTempC/Rh, `enablingTools: [hold_flowers, process_value_added_batch, sell_direct]` | `observability.ts` (344-380) | source-verified |
| Alerts | failed cooler → `flower_cooler:<id>:COOLING_REQUIRED` (message names `hold_flowers`); full → `flower_capacity:<id>:COOLER_FULL` (names `sell_product`) | `observe-alerts.ts#flowerCoolerAlerts` (3011-3046) | source-verified |
| Rejection codes | `COOLING_REQUIRED` (build_structure / repair_structure), `COOLER_FULL` (with requested/capacity/held/remaining), `NON_ORNAMENTAL_LOT`, `INVALID_QUANTITY`, `QUALITY_REFUSED` | `storage.ts#holdFlowers`, `infrastructure-assets.ts`, `flower-enterprise.ts` | source-verified |
| Non-destructive | every refusal returns the passed `state` unchanged (the harvest refusal re-queues the order but leaves the stand and inventory intact) | handlers above | source-verified |
| Recovery | `build_structure` → rebuild; `repair_infrastructure_asset` / `repair_structure` → repair; `hold_flowers` retry after capacity frees; `sell_direct` for cull | registry entries | source-verified |
| Bundle loss | `disposeFlowerLot` only fires for cull-grade lots; a refused hold never discards bunches | `market-channels.ts` (258-285) | source-verified |

## Trace

- **Observable:** the overnight result, `flowerCooler` slice, alerts and deadlines are all in `buildObservation`.
- **Recoverable:** each rejection names the exact next tool; the lot survives; a repaired cooler lets the queued harvest resume (`activate_work_order` still required).
- **Durable:** observation is derived, no writer for the view.

## Gaps

- **FC-L2 (Low):** `failed` and `enablingTool` in the view use structure condition only, while the gate also fails on `asset.failed`; so the observation can advertise `manage_storage` while `hold_flowers` returns `COOLING_REQUIRED` + `repair_structure`.
- **FC-L3 (Low):** no `nightsHeld` and no per-lot spoilage risk readout; `get_storage_status` flower rows omit `storageStructureId`.
- **FC-M2 (Medium):** the full-cooler alert names `sell_product`, which a flower-only farm cannot call.
