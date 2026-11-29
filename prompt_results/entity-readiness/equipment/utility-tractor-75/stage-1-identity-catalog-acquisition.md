# Stage 1 — Identity, catalog and acquisition — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: catalog `utility_tractor_75` T1/75 hp/7 L/h/70 L/0-day/`transport_machine` | `catalog/data/equipment.json:5-28` |
| source-verified: catalog load + operations union | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8` |
| source-verified: machine validation at load | `catalog/equipment.ts:189,213` |
| source-verified: status tool | `tools/registry/machinery.ts#machineryToolEntries:605,609` |
| source-verified: prices 2,800,000/1,470,000/63,000¢; used mint 58 / 2,000 h | `catalog/data/equipment.json:19-21`; `equipment-acquisition.ts:53,107`; `machinery.ts:512` |
| source-verified: T1 exempt from T2/T3 certification | `equipment-acquisition.ts#machineTierAllowedFor:38-50` |

## Full implementation trace

**Public tool/action.** `buy_machine`, `get_machinery_status`, `sell_machine` (`machinery.ts#machineryToolEntries:605`). Catalog authority is the single `utility_tractor_75` row.

**Registration/availability.** One entry per name, provider-visible; T1 needs no saved certification, so acquisition depends on cash and delivery state.

**Handler → engine mutation.** `buyMachine` (`equipment-acquisition.ts:53`) charges new/used/lease from catalog, stamps `availableDay` from the 0-day lead, mints a used unit at `USED_MACHINE_CONDITION` 58 / 2,000 h (`machinery.ts:512`), and recomputes cash once.

**Scheduler/Night.** `machineDelivered` gates work (`scheduler/machine-capability.ts`); leases repossess at expiry.

**Persisted state/invariants.** Condition, hours, full-condition value basis, resale, tank and delivery stamps persist; invariants bound them (`invariants.ts:115`).

**Observation/alert.** `get_machinery_status` publishes condition, hours and cold-start risk.

**Ledger/NAV/settlement.** Acquisition posts equipment↔cash once; NAV reads the state-derived resale basis (`scoring.ts:968`).

## Conclusion

Catalog identity, all three prices, 0-day lead and used mint are state-derived and live. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
