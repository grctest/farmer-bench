# Stage 1 — Identity, catalog and acquisition — Row-crop tractor (300 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: T3/300 hp/26 L per h/500 L/21-day lead/`transport_machine`; 16M/8.4M/360k | `catalog/data/equipment.json` |
| source-verified: absent from starting fleet | `catalog/data/equipment.json#starting_fleet` |
| source-verified: load/operations/validation and status after acquisition | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213`; `tools/registry/machinery.ts:694` |
| source-verified: T3 certification gate, used mint 58/2,000 h, 21-day delivery | `engine/equipment-acquisition.ts#machineTierAllowedFor:38-50`; `tools/registry/machinery.ts:898,938,1204-1205,622-632` |

## Trace

`buy_machine` is single provider-visible; `get_machinery_status` shows the machine only after acquisition. One catalog row is authoritative. T3 requires saved `equipment_training` (or `operatorQualifiedTiers`), checked from state. The handler charges 16,000,000¢/8,400,000¢/360,000¢, stamps an `availableDay` 21 days out via `dayOrdinal`, and mints used at condition 58 / 2,000 h; the lead cannot be bypassed by a caller and is tracked by `machineDelivered`/delivery queue. Cash and NAV post once. Evidence class: **source-verified**; no dispatcher probe.
