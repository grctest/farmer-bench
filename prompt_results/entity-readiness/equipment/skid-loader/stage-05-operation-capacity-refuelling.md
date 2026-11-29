# Stage 05 — Operation, capacity, buffers and refuelling — Skid loader

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 5 L/h from 70 L tank; refuel from 2,000 L yard, 5 L reserve | `catalog/data/equipment.json`; `machinery-logistics.ts#refuelToolEntry:487` | source-verified |
| 120¢/L + 15¢/L; 2%@500, 5%@1,000; elevator +20¢/L | `machinery.ts#dieselQuoteCentsPerL:1152`; `fuel-pricing.ts:4-42` | source-verified |
| Fuel-out gates job with `enablingTool: refuel` | `scheduler/machine-capability.ts:245-280` | source-verified |

## Complete trace
- **Public tool/action:** `refuel`, construct activation.
- **Registration/availability:** single refuel entry; loader tank stamped.
- **Handler:** refuel debits yard tank + ledger; hours burn at 5 L/h.
- **Engine mutation:** `fuelBurnAgainstReserve` blocks at 5 L.
- **Scheduler/Night:** tank draw `machinery-system.ts:328-426`.
- **Persisted state/invariants:** integer litres/cents; no caller price.
- **Observation/alert:** `FUEL_RESERVE_LOW` with enabling tool.
- **Ledger/NAV:** one yard diesel posting.
- **Evidence class:** source-verified.
