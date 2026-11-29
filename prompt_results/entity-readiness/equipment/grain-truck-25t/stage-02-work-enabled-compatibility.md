# Stage 02 — Work enabled and compatibility — Grain truck + trailer

**Stage verdict: Partially functional (source-verified).** Haul gate exists but understates soybean weight.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `checkMachineConfigure` binds only haul/unload work | `machinery.ts#checkMachineConfigure:701` | source-verified |
| Payload, 80,000 lb GVW, Feb–Apr 15,000 lb spring axle, 150-mi CDL exemption checks | `engine/crop-haul.ts#haulLoadGate:60`; `scheduler/index.ts:455` | source-verified |
| Weight arithmetic hardcodes 56 lb/bu for every grain (active finding) | `crop-haul.ts:82,91`; `elevator.ts#DEFAULT_BUSHEL_WEIGHT_LB:39` | source-verified |
| Legal load moves bushels via `loadGrainHandlingCatalog` | `catalog/grain-handling.ts`; `scheduler/index.ts` settlement | source-verified |

## Complete trace
- **Public tool/action:** `configure_machine`, `start_work_order`/`activate_work_order` (`haul_grain`).
- **Registration/availability:** one entry; `machine-capability.ts` binds truck.
- **Handler:** `haulLoadGate` checks payload/GVW/axle/CDL; over-limit refused.
- **Engine mutation:** `truckLoadsForBushels` and distance derived from catalog/state; payloadBu uses 56 lb/bu.
- **Scheduler/Night:** compliance posted at `scheduler/index.ts:454-455`.
- **Persisted state/invariants:** lot quantity/capacity persist.
- **Observation/alert:** `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT`, `CDL_EXEMPTION_EXCEEDED`.
- **Ledger/NAV:** freight/settlement from persisted lot.
- **Evidence class:** source-verified (finding `payload-weight`, Low).
