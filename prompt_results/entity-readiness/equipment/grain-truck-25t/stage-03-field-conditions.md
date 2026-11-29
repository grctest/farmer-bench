# Stage 03 — Best and worst field conditions — Grain truck + trailer

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `wearPoints = min(5, h × wearFactor × 0.1 × weatherWearMultiplier)` | `machinery.ts#applyMachineWear:232` | source-verified |
| Mud ×2.5 / frozen ×1.6 / forced ×1.5 | `machinery.ts#weatherWearMultiplier:152` | source-verified |
| Grounding at 40; 0.35 L/km distance burn | `machinery.ts:509,578`; `machinery-system.ts#roadHaulBurnL:629` | source-verified |

## Complete trace
- **Public tool/action:** haul activation with optional traffic override.
- **Registration/availability:** shared `machine-capability.ts` gates.
- **Handler:** binds truck, grounds sub-40 units, computes distance burn from destination.
- **Engine mutation:** `applyMachineWear` writes condition/hours; tank debited by distance.
- **Scheduler/Night:** `machinery-system.ts:328-426`, `workOrderFuelBurnL:705`.
- **Persisted state/invariants:** condition/hours/fuel persist; distance `remainingDistanceKm` tracked on order (`work-orders.ts:955`).
- **Observation/alert:** `infrastructure.machines` publishes mud hours/grounded.
- **Ledger/NAV:** wear→repairs; fuel→yard quote (see `dist-fuel` finding).
- **Evidence class:** source-verified.
