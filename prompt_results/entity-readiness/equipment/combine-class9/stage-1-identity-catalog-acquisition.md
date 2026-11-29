# Stage 1 — Identity, catalog and acquisition — Combine (class 9)

**Stage verdict: Fully functional (source-verified).** Runtime not probed; economic viability not established.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `combine_class9`, T2, 24M/12.6M/540k, 35 d, 45 L/h, 700 L, 420 bu, 3 capabilities | `catalog/data/equipment.json`; `catalog/equipment.ts#parseEquipmentCatalog:177`, `#validateMachine:213` | source-verified |
| Absent from starting fleet; appears only after acquisition | `catalog/data/equipment.json` `starting_fleet`; `engine/scenario.ts:413` | source-verified |
| Used mint 58 / 2,000 h; distinct ID; lead delayed and un bypassable | `tools/registry/machinery.ts#buy_machine:800` (`:1122-1123`, `:1185-1193`) | source-verified |
| Cash/inventory/NAV post once; tank stamped from catalog | `machinery.ts#catalogFuelStamp:149`; `postLedgerEntry` | source-verified |

## Complete trace
- **Public tool/action + schema:** `buy_machine` (`equipmentId`, `used`, options, financing); `get_machinery_status`.
- **Registration/availability:** single registry entry; `machineTierAllowedFor` T2 gate; catalog required.
- **Handler:** `buy_machine:800` dedups by `equipmentOrderKey`, ignores caller `machineId`, stamps `availableYearIndex`/`availableDay` from lead.
- **Engine mutation:** append `MachineState`; balanced `postLedgerEntry`.
- **Scheduler/Night:** delivery becomes available at lead ordinal; `applyMachineOdometer` night pass (`machinery-system.ts:525`).
- **Persisted state/invariants:** lead/availability stamps persist; `assertStateInvariants`.
- **Observation/alert:** status map publishes condition/hours/`fuelTankL`/resale; codes `USED_UNAVAILABLE`, `TIER_NOT_QUALIFIED`.
- **Ledger/NAV:** one cash/equipment posting; NAV via `resaleValueAtCondition`/`realisticResaleValueCents`.
- **Evidence class:** source-verified; no runtime probe.
