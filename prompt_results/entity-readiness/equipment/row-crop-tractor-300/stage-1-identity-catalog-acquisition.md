# Stage 1 — Identity, catalog and acquisition — Row-crop tractor (300 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: catalog `row_crop_tractor_300` T3/300 hp/26 L/h/500 L/21-day/`transport_machine` | `catalog/data/equipment.json:59-82` |
| source-verified: catalog load + operations union + validation | `catalog/equipment.ts:177,8,189,213` |
| source-verified: status only after acquisition | `tools/registry/machinery.ts#machineryToolEntries:605,609` |
| source-verified: prices 16,000,000/8,400,000/360,000¢; used mint 58/2,000 h | `equipment.json:73-75`; `equipment-acquisition.ts:53,107`; `machinery.ts:512` |
| source-verified: starting fleet omits `row_crop_tractor_300`; 21-day lead delays availability | `equipment.json:993+`; `equipment.json:82`; `equipment-acquisition.ts:53` |

## Full implementation trace

**Public tool/action.** `buy_machine`, `get_machinery_status`, `sell_machine` (`machinery.ts#machineryToolEntries:605`).

**Registration/availability.** One entry per name; T3 requires `operatorQualifiedTiers` containing `T3` (`equipment-acquisition.ts:38-50`); the 21-day lead stamps a future `availableDay`.

**Handler → engine mutation.** `buyMachine` charges from catalog, mints a used unit at 58/2,000 h, records purchase basis and recomputes cash once; the unit cannot work until delivered.

**Scheduler/Night.** `machineDelivered` gates work until the 21-day lead elapses; leases repossess at expiry.

**Persisted state/invariants.** Condition, hours, basis, tank, delivery stamps; invariants bound them.

**Observation/alert.** `get_machinery_status` shows the unit only after acquisition, with condition/hours/cold-start risk.

**Ledger/NAV/settlement.** Acquisition posts equipment↔cash once; NAV reads state-derived resale basis.

## Conclusion

T3 identity, prices, starting-fleet omission and 21-day lead are state-derived and live. Evidence class: **source-verified**; no dispatcher probe.
