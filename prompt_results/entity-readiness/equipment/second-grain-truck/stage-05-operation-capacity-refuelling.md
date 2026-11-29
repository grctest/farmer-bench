# Stage 05 — Operation, capacity, buffers and refuelling — Second grain truck

**Stage verdict: Partially functional (source-verified).** Both trucks can refuel from the yard; distance burn is charged per tick.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 0.35 L/km from 300 L tank; refuel from 2,000 L yard, 5 L reserve | `catalog/data/equipment.json`; `machinery-logistics.ts#refuelToolEntry:487` | source-verified |
| Two trucks can refuel without overdraft (accounted per unit) | `machinery-logistics.ts:519-648` | source-verified |
| 120¢/L + 15¢/L; 2%@500, 5%@1,000; elevator +20¢/L | `machinery.ts#dieselQuoteCentsPerL:1152`; `fuel-pricing.ts:4-42` | source-verified |
| Distance burn ignores progress and posts per tick (active finding) | `machinery-system.ts:629-664`; `scheduler/index.ts:2107` | source-verified |

## Complete trace
- **Public tool/action:** `refuel` per truck; shared yard tank.
- **Registration/availability:** single refuel entry; both units carry stamped tanks.
- **Handler:** refuel debits yard tank + ledger per unit; distance burn via destination.
- **Engine mutation:** `roadHaulBurnL` returns full one-way distance, independent of progress.
- **Scheduler/Night:** `workOrderFuelBurnL` per progressed tick per order.
- **Persisted state/invariants:** `remainingDistanceKm` exists but unused by burn helper; yard tank shared.
- **Observation/alert:** fuel-out gate with `enablingTool: refuel`.
- **Ledger/NAV:** distance fuel posted each tick (finding `dist-fuel`, Medium). Adding a truck multiplies the defect.
- **Evidence class:** source-verified.
