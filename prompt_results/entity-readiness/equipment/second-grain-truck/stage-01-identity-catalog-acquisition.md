# Stage 01 — Identity, catalog and acquisition — Second grain truck

**Stage verdict: Fully functional (source-verified).** Runtime not probed; economics not established.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `grain_truck_second` distinct T1 ID, 4.5M/2.3625M/101.25k, 7 d, 0.35 L/km, 300 L, 25-ton; 3 capabilities | `catalog/data/equipment.json`; `catalog/equipment.ts#parseEquipmentCatalog:177` | source-verified |
| Absent from starting fleet; tracked independently after acquisition | `catalog/data/equipment.json` `starting_fleet`; `scenario.ts:413` | source-verified |
| Used mint 58/2,000 h; distinct `machineId`; one cash/NAV posting | `machinery.ts#buy_machine:800` (`:1122-1123`) | source-verified |
| Tank stamped from catalog (was a finding, now fixed) | `machinery.ts#catalogFuelStamp:149` (`:1183`, `:1813`) | source-verified |

## Complete trace
- **Public tool/action:** `buy_machine`, `get_machinery_status`.
- **Registration/availability:** distinct catalog row; `parseEquipmentCatalog` rejects duplicate IDs (`equipment.ts:185-187`).
- **Handler:** `buy_machine:800` dedups by order key; ignores caller id; stamps lead.
- **Engine mutation:** append separate `MachineState`; balanced `postLedgerEntry`.
- **Scheduler/Night:** delivery at lead ordinal; unconditional odometer (`machinery-system.ts:525`).
- **Persisted state/invariants:** per-unit hours/condition/service clock; `assertStateInvariants`.
- **Observation/alert:** status map exposes each unit independently with `payloadTons`/resale.
- **Ledger/NAV:** cash↔equipment once; selling second does not disturb first.
- **Evidence class:** source-verified; **runtime-probed: none.**
