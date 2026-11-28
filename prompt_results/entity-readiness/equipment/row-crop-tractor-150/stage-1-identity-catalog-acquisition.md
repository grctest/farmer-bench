# Stage 1 — Identity, catalog and acquisition — Row-crop tractor (150 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: T2/150 hp/14 L per h/250 L/7-day lead/`transport_machine`; 7M/3.675M/157.5k | `catalog/data/equipment.json` |
| source-verified: catalog load, operations union, validation | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213` |
| source-verified: status tool, T2 certification gate | `tools/registry/machinery.ts:694`; `engine/equipment-acquisition.ts#machineTierAllowedFor:38-50` |
| source-verified: used mint 58/2,000 h, delivery stamp | `tools/registry/machinery.ts:938,1204-1205` |
| source-verified: starting fleet condition 55/5,800 h/3,800,000¢ | `catalog/data/equipment.json#starting_fleet` |

## Trace

`buy_machine`/`get_machinery_status`/`sell_machine` are single provider-visible entries (`tools/registry/machinery.ts#machineryToolEntries`). One registry row is authoritative; T2 requires saved `equipment_training` (or `operatorQualifiedTiers`), checked from state, never a caller argument. `buyMachine` adds the asset and records basis; the handler charges 7,000,000¢/3,675,000¢/157,500¢ from the catalog, stamps a 7-day delivery, and mints used at condition 58 / 2,000 h. Cash and NAV post once; delivery is gated by `machineDelivered` and late leases repossessed at Night. Status publishes condition/hours and cold-start risk. Evidence class: **source-verified**; no dispatcher probe.
