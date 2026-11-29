# Stage 01 — Identity, catalog and acquisition — Grain truck + trailer (25 short tons)

**Stage verdict: Fully functional (source-verified).** Runtime not probed; economics not established.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `grain_truck_25t`, T1, 4M/2.1M/90k, 7 d, 0.35 L/km, 300 L, 25-ton payload; `haul`/`unload_grain`/`transport_machine` | `catalog/data/equipment.json`; `catalog/equipment.ts#parseEquipmentCatalog:177` | source-verified |
| Starting fleet 60 / 6,500 h / 2,200,000¢ | `catalog/data/equipment.json` `starting_fleet`; `scenario.ts:413` | source-verified |
| Used mint 58 / 2,000 h; distinct ID; one cash/NAV posting | `machinery.ts#buy_machine:800` (`:1122-1123`) | source-verified |
| Bought unit stamped with 300 L tank (was a finding, now fixed) | `tools/registry/machinery.ts#catalogFuelStamp:149` (`:1183`, `:1813`) | source-verified |

## Complete trace
- **Public tool/action:** `buy_machine`, `get_machinery_status`.
- **Registration/availability:** single entry; tier gate; catalog required.
- **Handler:** `buy_machine:800` dedups by order key, ignores caller id, stamps lead/availability.
- **Engine mutation:** append `MachineState`; balanced `postLedgerEntry`.
- **Scheduler/Night:** delivery at lead ordinal; `applyMachineOdometer` night pass (`machinery-system.ts:525`).
- **Persisted state/invariants:** 500 km service clock persists; `assertStateInvariants`.
- **Observation/alert:** status map publishes `payloadTons`, `fuelTankL`, resale anchors.
- **Ledger/NAV:** cash↔equipment once; NAV via `resaleValueAtCondition`/`realisticResaleValueCents`.
- **Evidence class:** source-verified; **runtime-probed: none.**
