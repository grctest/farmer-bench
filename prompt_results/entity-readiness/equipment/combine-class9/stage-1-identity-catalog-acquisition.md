# Stage 1 — Identity, catalog and acquisition — Combine (class 9)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: T2/45 L per h/700 L/35-day/420 bu/`harvest`,`unload_grain`,`transport_machine`; 24M/12.6M/540k | `catalog/data/equipment.json` |
| source-verified: absent from starting fleet | `catalog/data/equipment.json#starting_fleet` |
| source-verified: load/operations/validation/status | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213`; `tools/registry/machinery.ts:694` |
| source-verified: T2 certification, used mint 58/2,000 h, 35-day delivery | `engine/equipment-acquisition.ts#machineTierAllowedFor:38-50`; `tools/registry/machinery.ts:898,938,1204-1205,622-632` |

## Trace

`buy_machine`/`get_machinery_status` are single provider-visible entries; status shows this combine only after acquisition. One catalog row is authoritative; T2 requires saved `equipment_training`. The handler charges 24,000,000¢/12,600,000¢/540,000¢, stamps a 35-day `availableDay` via `dayOrdinal`, and mints used at condition 58 / 2,000 h; the lead cannot be bypassed. Cash and NAV post once. Evidence class: **source-verified**; no dispatcher probe.
