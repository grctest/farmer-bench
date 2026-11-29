# Stage 5 — Operation, capacity, buffers and refuelling — Combine (used class 7)

**Stage verdict: Fully functional (source-verified).** 32 L/h from a 500 L tank, 350 bu buffer, yard-priced refuel.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 32 L/h, 500 L tank, 5 L reserve | `catalog/data/equipment.json`; `machinery.ts#machineFuelBurnL:1280` | source-verified |
| `refuel` from 2,000 L yard tank, reserve 5 L | `tools/registry/machinery-logistics.ts#refuelToolEntry:487` | source-verified |
| 120¢/L + 15¢/L delivery; 2%@500 L, 5%@1,000 L; elevator +20¢/L | `machinery.ts#dieselQuoteCentsPerL:1152`; `fuel-pricing.ts:4-42` | source-verified |
| Grain-tank-full / fuel-out gate with enabling tools | `scheduler/machine-capability.ts:245-280` | source-verified |

## Complete trace
- **Public tool/action:** `refuel`, `unload_grain`; one refuel entry, schema admits litres/yard source.
- **Registration/availability:** `catalogFuelStamp` stamps 500 L on acquisition; `inFuelRegime` true.
- **Handler:** `refuel` debits yard tank and ledger; `unload_grain` moves bushels to truck/bin.
- **Engine mutation:** `fuelBurnAgainstReserve` blocks at 5 L; `grainTankBu` gates the pass.
- **Scheduler/Night:** tank draw at `machinery-system.ts:328-426`.
- **Persisted state/invariants:** integer litres/bushels/cents; no caller-supplied price.
- **Observation/alert:** `FUEL_RESERVE_LOW` / `GRAIN_TANK_FULL` with `enablingTool: refuel|unload_grain`.
- **Ledger/NAV:** yard diesel posted once per delivery.
- **Evidence class:** source-verified (see F-EQ-01 citation drift, Low).
