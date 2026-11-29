# Stage 5 — Operation, capacity, buffers and refuelling — Combine (class 9)

**Stage verdict: Fully functional (source-verified).** 45 L/h from a 700 L tank; 420 bu buffer.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 45 L/h, 700 L tank, 5 L reserve | `catalog/data/equipment.json`; `machinery.ts#machineFuelBurnL:1280` | source-verified |
| `refuel` from 2,000 L yard tank | `tools/registry/machinery-logistics.ts#refuelToolEntry:487` | source-verified |
| 120¢/L + 15¢/L; 2%@500, 5%@1,000; elevator +20¢/L | `machinery.ts#dieselQuoteCentsPerL:1152`; `fuel-pricing.ts:4-42` | source-verified |
| Tank-full/fuel-out gate with enabling tools | `scheduler/machine-capability.ts:245-280` | source-verified |

## Complete trace
- **Public tool/action:** `refuel`, `unload_grain` (single registrations).
- **Registration/availability:** `catalogFuelStamp` stamps 700 L; `inFuelRegime` true.
- **Handler:** refuel debits yard tank + ledger; unload moves bushels.
- **Engine mutation:** `fuelBurnAgainstReserve` blocks at 5 L; 420 bu `grainTankBu` gates pass.
- **Scheduler/Night:** tank draw `machinery-system.ts:328-426`.
- **Persisted state/invariants:** integer litres/bushels/cents; no caller price.
- **Observation/alert:** `FUEL_RESERVE_LOW`/`GRAIN_TANK_FULL` with enabling tools.
- **Ledger/NAV:** one yard diesel posting.
- **Evidence class:** source-verified (F-EQ-01 citation drift, Low).
