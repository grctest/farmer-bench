# Stage 03 — Best and worst field conditions — Second grain truck

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `wearPoints = min(5, h × wearFactor × 0.1 × weatherWearMultiplier)` per truck | `machinery.ts#applyMachineWear:232` | source-verified |
| Mud ×2.5 / frozen ×1.6 / forced ×1.5 | `machinery.ts#weatherWearMultiplier:152` | source-verified |
| Grounding at 40; 0.35 L/km distance burn per unit | `machinery.ts:509,578`; `machinery-system.ts#roadHaulBurnL:629` | source-verified |

## Complete trace
- **Public tool/action:** haul activation with traffic override per truck.
- **Registration/availability:** shared `machine-capability.ts` gates, keyed by machine ID.
- **Handler:** grounds sub-40 units; computes distance burn from destination.
- **Engine mutation:** `applyMachineWear` per machine; tank debited per machine.
- **Scheduler/Night:** `machinery-system.ts:328-426`, `workOrderFuelBurnL:705`.
- **Persisted state/invariants:** `remainingDistanceKm` per order (`work-orders.ts:955`).
- **Observation/alert:** `infrastructure.machines` publishes per-unit mud hours/grounded.
- **Ledger/NAV:** wear→repairs; fuel→yard quote (see `dist-fuel`).
- **Evidence class:** source-verified; fuel line doubles with two trucks only if burn is per load (see finding).
