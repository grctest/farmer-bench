# Stage 1 — Identity, catalog and acquisition — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: catalog `sprayer_self_propelled` — T3, `spray`+`transport_machine`, 12 L/h, 400 L, 35-day, 14M/7.35M/315k | `catalog/data/equipment.json` |
| source-verified: absent from starting fleet | `catalog/data/equipment.json#starting_fleet` |
| source-verified: load/operations/validation, status | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213`; `tools/registry/machinery.ts:694` |
| source-verified: T3 certification, used mint 58/2,000 h, 35-day delivery | `engine/equipment-acquisition.ts#machineTierAllowedFor:38-50`; `tools/registry/machinery.ts:898,938,1204-1205,622-632` |

## Trace

`buy_machine`/`get_machinery_status` are single provider-visible entries; status shows the sprayer only after acquisition. One catalog row is authoritative; T3 requires saved `equipment_training`. The handler charges 14,000,000¢/7,350,000¢/315,000¢, stamps a 35-day `availableDay` via `dayOrdinal`, and mints used at condition 58 / 2,000 h; the lead cannot be bypassed. Cash and NAV post once. Evidence class: **source-verified**; no dispatcher probe.
