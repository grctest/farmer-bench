# Stage 03 — Best and worst field conditions — Skid loader

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `wearPoints = min(5, h × wearFactor × 0.1 × weatherWearMultiplier)` | `machinery.ts#applyMachineWear:232` | source-verified |
| Mud ≥0.85 ×2.5; frozen <2 °C ×1.6; forced ×1.5 | `machinery.ts#weatherWearMultiplier:152` | source-verified |
| Grounding at 40; 5 L/h debited from 70 L tank | `machinery.ts:509,578,1280`; `loaderFuelStamp:132` | source-verified |

## Complete trace
- **Public tool/action:** construct activation with traffic override.
- **Registration/availability:** shared `machine-capability.ts` gates.
- **Handler:** grounds sub-40 units; computes 5 L/h burn.
- **Engine mutation:** `applyMachineWear` writes condition/hours; tank debited with 5 L reserve.
- **Scheduler/Night:** `machinery-system.ts:328-426`.
- **Persisted state/invariants:** condition/hours/fuel persist.
- **Observation/alert:** `infrastructure.machines` publishes mud hours/grounded.
- **Ledger/NAV:** wear→repairs; fuel→yard quote.
- **Evidence class:** source-verified.
