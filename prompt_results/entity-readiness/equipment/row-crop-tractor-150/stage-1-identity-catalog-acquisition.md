# Stage 1 — Identity, catalog and acquisition — Row-crop tractor (150 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: catalog `row_crop_tractor_150` T2/150 hp/14 L/h/250 L/7-day/`transport_machine` | `catalog/data/equipment.json:32-55` |
| source-verified: catalog load + operations union + validation | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `:189,213` |
| source-verified: status tool | `tools/registry/machinery.ts#machineryToolEntries:605,609` |
| source-verified: prices 7,000,000/3,675,000/157,500¢; used mint 58 / 2,000 h | `equipment.json:49-51`; `equipment-acquisition.ts:53,107`; `machinery.ts:512` |
| source-verified: 7-day lead delays availability; T2 certification gate | `equipment.json:55`; `equipment-acquisition.ts#machineTierAllowedFor:38` |

## Full implementation trace

**Public tool/action.** `buy_machine`, `get_machinery_status`, `sell_machine` (`machinery.ts#machineryToolEntries:605`).

**Registration/availability.** One entry per name; T2 requires `operatorQualifiedTiers` containing `T2` (`equipment-acquisition.ts:38-50`), so acquisition depends on certification, cash and the 7-day delivery queue.

**Handler → engine mutation.** `buyMachine` (`equipment-acquisition.ts:53`) charges from catalog, stamps `availableDay` from the 7-day lead, mints a used unit at 58 / 2,000 h (`machinery.ts:512`), records purchase basis and recomputes cash once.

**Scheduler/Night.** `machineDelivered` gates work until the lead elapses; leases repossess at expiry.

**Persisted state/invariants.** Condition, hours, basis, tank, delivery stamps; invariants bound them (`invariants.ts:115`).

**Observation/alert.** `get_machinery_status` publishes condition/hours/cold-start risk.

**Ledger/NAV/settlement.** Acquisition posts equipment↔cash once; NAV reads state-derived resale basis (`scoring.ts:968`).

## Conclusion

T2 identity, three prices, 7-day lead and certification gate are state-derived and live. Evidence class: **source-verified**; no dispatcher probe.
