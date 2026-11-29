# Stage 1 — Identity, catalog and acquisition — Combine (used class 7)

**Stage verdict: Fully functional (source-verified).** Runtime not probed; economic viability not established.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `combine_class7`, T1, 9.5M/4.9875M/213.75k, 14 d, 32 L/h, 500 L, 350 bu, `harvest`/`unload_grain`/`transport_machine` | `catalog/data/equipment.json`; `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213` | source-verified |
| Starting fleet 60 / 4,100 h / 5,500,000¢; value consumed by NAV not a notice | `catalog/data/equipment.json` `starting_fleet`; `engine/scenario.ts:413` | source-verified |
| Used mint 58 / 2,000 h; distinct `nextMachineId`; lead activation; one cash posting | `tools/registry/machinery.ts#buy_machine:800` (`:1122-1123`, `:1185-1193`) | source-verified |
| Tank stamped from catalog; status exposes condition/hours/tank/resale | `machinery.ts#catalogFuelStamp:149` (`:1183`); status map `:691-785` | source-verified |

## Complete trace
- **Public tool/action + schema:** `buy_machine` (`machinery`, `M/A/E`; args `equipmentId`, `used`, options, financing); `get_machinery_status` (no args).
- **Registration/availability:** single entry in `machineryToolEntries`; tier gate `machineTierAllowedFor`; catalog row required.
- **Handler:** `buy_machine` at `tools/registry/machinery.ts:800`; idempotency via `equipmentOrderKey`; caller `machineId` ignored.
- **Engine mutation:** append `MachineState` with condition/hours/lead stamps; `postLedgerEntry` debits cash/equipment once.
- **Scheduler/Night:** `applyMachineOdometer` unconditional night pass (`machinery-system.ts:525`); delivery at availability ordinal.
- **Persisted state/invariants:** `MachineState` fields persist; `assertStateInvariants` (`state/invariants.ts`).
- **Observation/alert:** status map publishes condition/hours/`fuelTankL`/`catalogResaleAnchorCents`; codes `USED_UNAVAILABLE`, `TIER_NOT_QUALIFIED`, `INSUFFICIENT_CASH`.
- **Ledger/NAV:** cash↔equipment balanced; NAV via `resaleValueAtCondition`/`realisticResaleValueCents` in `scoreFarmRun`.
- **Evidence class:** source-verified (direct read, 2026-11-28); no runtime probe.
