# Stage 1 — Identity, catalog and acquisition — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: catalog `utility_tractor_75` — T1, 75 hp, 7 L/h, 70 L, 0-day lead, `transport_machine` | `catalog/data/equipment.json` |
| source-verified: catalog load and operations union | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8` |
| source-verified: machine validation at load | `catalog/equipment.ts#validateMachine:213` |
| source-verified: status tool | `tools/registry/machinery.ts#machineryToolEntries:694` |
| source-verified: prices 2,800,000¢ / 1,470,000¢ / 63,000¢; used mint condition 58 / 2,000 h | `tools/registry/machinery.ts:938,1204-1205`; `engine/equipment-acquisition.ts:53,107` |
| source-verified: starting fleet condition 65 / 3,200 h / 1,800,000¢ | `catalog/data/equipment.json#starting_fleet` |

## Full implementation trace

**Public tool/action.** `buy_machine`, `get_machinery_status`, `sell_machine` (`tools/registry/machinery.ts#machineryToolEntries`). Catalog authority is the single `utility_tractor_75` row.

**Registration/availability.** One entry per name, provider-visible schemas; T1 is exempt from the T2/T3 operator-certification gate (`engine/equipment-acquisition.ts#machineTierAllowedFor:38-50`), so acquisition depends only on cash and delivery state.

**Handler → engine mutation.** `buy_machine` charges new/used/lease from catalog state, stamps `availableDay` from the 0-day lead, and mints a used unit at `USED_MACHINE_CONDITION` (58) and 2,000 engine hours. `buyMachine` adds the asset and records purchase basis; cash is recomputed once.

**Scheduler/Night.** `machineDelivered` gates work; expired leases are repossessed at Night.

**Persisted state/invariants.** Condition, hours, full-condition value basis, resale, tank and delivery stamps persist; invariants bound those fields.

**Observation/alert.** `get_machinery_status` publishes condition, hours and cold-start risk.

**Ledger/NAV/settlement.** Acquisition posts equipment↔cash once; NAV reads the state-derived resale basis.

## Conclusion

Catalog identity, all three prices, 0-day lead and used mint are state-derived and live. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
