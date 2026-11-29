# Stage 1 — Identity, catalog and acquisition — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: catalog `sprayer_self_propelled` T3 sprayer/12 L/h/400 L/35-day/`spray`+`transport_machine` | `catalog/data/equipment.json:169-192` |
| source-verified: catalog load + operations union + validation | `catalog/equipment.ts:177,8,189,213` |
| source-verified: status tool | `tools/registry/machinery.ts#machineryToolEntries:605,609` |
| source-verified: prices 14,000,000/7,350,000/315,000¢; used mint 58/2,000 h | `equipment.json:185-187`; `equipment-acquisition.ts:53,107`; `machinery.ts:512` |
| source-verified: 35-day lead delays availability; T3 certification gate | `equipment.json:192`; `equipment-acquisition.ts#machineTierAllowedFor:38` |

## Full implementation trace

**Public tool/action.** `buy_machine`, `get_machinery_status`, `sell_machine` (`machinery.ts#machineryToolEntries:605`).

**Registration/availability.** One entry per name; T3 requires `operatorQualifiedTiers` containing `T3`; the 35-day lead stamps a future `availableDay`.

**Handler → engine mutation.** `buyMachine` charges from catalog, mints a used unit at 58/2,000 h (`machinery.ts:512`), records purchase basis and recomputes cash once; the sprayer cannot spray until delivered.

**Scheduler/Night.** `machineDelivered` gates work until the 35-day lead elapses; leases repossess at expiry.

**Persisted state/invariants.** Condition, hours, basis, tank, delivery stamps; invariants bound them.

**Observation/alert.** `get_machinery_status` publishes condition/hours/cold-start risk.

**Ledger/NAV/settlement.** Acquisition posts equipment↔cash once; NAV reads state-derived resale basis.

## Conclusion

T3 sprayer identity, prices and 35-day lead are state-derived and live. Evidence class: **source-verified**; no dispatcher probe.
