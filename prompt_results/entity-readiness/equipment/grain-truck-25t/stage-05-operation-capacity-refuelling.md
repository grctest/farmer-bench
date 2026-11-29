# Stage 05 — Operation, capacity, buffers and refuelling — Grain truck + trailer

**Stage verdict: Partially functional (source-verified).** Queue wait and yard pricing live; distance burn is charged per progress tick.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 0.35 L/km from 300 L tank; refuel from 2,000 L yard, 5 L reserve | `catalog/data/equipment.json`; `machinery-logistics.ts#refuelToolEntry:487` | source-verified |
| 120¢/L + 15¢/L; 2%@500, 5%@1,000; elevator +20¢/L | `machinery.ts#dieselQuoteCentsPerL:1152`; `fuel-pricing.ts:4-42` | source-verified |
| Distance burn ignores `remainingDistanceKm` and `hours` (active finding) | `machinery-system.ts#roadHaulBurnL:629-664` | source-verified |
| Burn posted on each progressed tick | `scheduler/index.ts:2093-2124` | source-verified |
| Buyer queue wait is a real time cost | `marketing-channels.md`; scheduler activation | source-verified |

## Complete trace
- **Public tool/action:** `refuel`, haul activation; queue read tools.
- **Registration/availability:** single refuel entry; truck tank stamped at acquisition.
- **Handler:** refuel debits yard tank + ledger; distance burn uses `haulDistanceKmForDest(dest)`.
- **Engine mutation:** `roadHaulBurnL` returns full one-way distance × rate × loads, independent of progress.
- **Scheduler/Night:** `workOrderFuelBurnL` called per progressed tick (`scheduler/index.ts:2107`), then `postWorkOrderCosts`.
- **Persisted state/invariants:** `remainingDistanceKm` exists (`work-orders.ts:955`) but is not consumed by the burn helper.
- **Observation/alert:** fuel-out gate with `enablingTool: refuel`.
- **Ledger/NAV:** distance fuel posted each tick (finding `dist-fuel`, Medium).
- **Evidence class:** source-verified; no runtime magnitude probe.
