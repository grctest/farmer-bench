# Stage 01 — Identity, catalog and acquisition — Skid loader

**Stage verdict: Fully functional (source-verified).** Runtime not probed; economics not established.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `skid_loader`, T1 loader, 3M/1.575M/67.5k, 0-day lead, 5 L/h, 70 L, `construct` | `catalog/data/equipment.json`; `catalog/equipment.ts#parseEquipmentCatalog:177` | source-verified |
| Used mint 58/2,000 h; immediate delivery | `machinery.ts#buy_machine:800` (`:1122-1123`, `leadTimeDays=0`) | source-verified |
| Tank stamped via loader family (0-day = yard-immediate) | `machinery.ts#loaderFuelStamp:132`; `catalogFuelStamp:149` | source-verified |
| Cash/inventory/NAV post once | `postLedgerEntry`; `scenario.ts:413` | source-verified |

## Complete trace
- **Public tool/action:** `buy_machine`, `get_machinery_status`.
- **Registration/availability:** single entry; T1 gate; catalog required.
- **Handler:** `buy_machine:800`; `delivered: leadTimeDays === 0` (`:1242`).
- **Engine mutation:** append `MachineState` with loader fuel stamp; balanced ledger post.
- **Scheduler/Night:** unconditional odometer (`machinery-system.ts:525`).
- **Persisted state/invariants:** `MachineState` persists; `assertStateInvariants`.
- **Observation/alert:** status publishes condition/hours/`fuelTankL`.
- **Ledger/NAV:** cash↔equipment once; NAV via resale helpers.
- **Evidence class:** source-verified; **runtime-probed: none.**
