# Stage 05 — Operation, capacity, buffers and refuelling — Irrigation pivot

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Fixed asset, finite application window; 12 L/h pump tank | `catalog/data/equipment.json`; `machinery.ts#machineFuelBurnL:1280` | source-verified |
| `refuel` from 2,000 L yard, 5 L reserve | `machinery-logistics.ts#refuelToolEntry:487` | source-verified |
| 120¢/L + 15¢/L; 2%@500, 5%@1,000; elevator +20¢/L | `machinery.ts#dieselQuoteCentsPerL:1152`; `fuel-pricing.ts:4-42` | source-verified |
| Depleted buffer gates pass with `enablingTool: refuel` | `scheduler/machine-capability.ts:245-280` | source-verified |

## Complete trace
- **Public tool/action:** `refuel`, irrigation activation.
- **Registration/availability:** single refuel entry; pump tank stamped.
- **Handler:** refuel debits yard tank + ledger; pump burn debits tank.
- **Engine mutation:** `fuelBurnAgainstReserve` blocks at 5 L.
- **Scheduler/Night:** tank draw `machinery-system.ts:328-426`.
- **Persisted state/invariants:** integer litres/cents; no caller price.
- **Observation/alert:** `FUEL_RESERVE_LOW` with enabling tool.
- **Ledger/NAV:** one yard diesel posting.
- **Evidence class:** source-verified.
