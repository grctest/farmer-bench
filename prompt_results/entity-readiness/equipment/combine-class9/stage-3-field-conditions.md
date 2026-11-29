# Stage 3 — Best and worst field conditions — Combine (class 9)

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `wearPoints = min(5, h × wearFactor × 0.1 × weatherWearMultiplier)` | `machinery.ts#applyMachineWear:232` | source-verified |
| Mud ≥0.85 ×2.5; frozen <2 °C ×1.6; forced ×1.5 | `machinery.ts#weatherWearMultiplier:152` | source-verified |
| `GROUNDED_CONDITION = 40`; 45 L/h debited | `machinery.ts:509`, `#machineGrounded:578`, `#machineFuelBurnL:1280` | source-verified |
| Rock ingestion 25,000¢ + 2 downtime days | `machinery.ts` rock-damage seam; Night roll | source-verified |

## Complete trace
- **Public tool/action:** work-order activation with optional `trafficOverride` (disclosed choice).
- **Registration/availability:** shared gates in `scheduler/machine-capability.ts`.
- **Handler:** binds machine, grounds sub-40 units.
- **Engine mutation:** `applyMachineWear` writes condition/hours/mud hours; `fuelBurnAgainstReserve` debits the 700 L tank with 5 L reserve.
- **Scheduler/Night:** `machinery-system.ts:328-426` tank draw/wear; `:525` odometer.
- **Persisted state/invariants:** condition/hours/fuel persist across tick.
- **Observation/alert:** `buildObservation` publishes mud hours/grounded/condition.
- **Ledger/NAV:** wear→`repairs`; fuel→yard quote.
- **Evidence class:** source-verified.
