# Stage 1 — Identity, catalog and acquisition — Combine (used class 7)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: catalog T1/32 L per h/500 L/14-day/350 bu/`harvest`,`unload_grain`,`transport_machine`; 9.5M/4.9875M/213.75k | `catalog/data/equipment.json` |
| source-verified: starting fleet condition 60 / 4,100 h / 5,500,000¢ resale | `catalog/data/equipment.json#starting_fleet` |
| source-verified: load/operations/validation/status | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213`; `tools/registry/machinery.ts:694` |
| source-verified: used mint 58/2,000 h (distinct from fleet instance), 14-day delivery | `tools/registry/machinery.ts:938,1204-1205,622-632` |

## Trace

`buy_machine`/`get_machinery_status` are single provider-visible entries; status shows the fleet instance at condition 60 / 4,100 h / 350 bu tank. One catalog row is authoritative. The handler charges 9,500,000¢/4,987,500¢/213,750¢, stamps a 14-day `availableDay`, and mints a used unit at condition 58 / 2,000 h distinct from the starting instance. The 5,500,000¢ starting resale value is a state field consumed by NAV, not a notice. Cash and NAV post once. Evidence class: **source-verified**; no dispatcher probe.
