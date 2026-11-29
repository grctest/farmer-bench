# Stage 03 — Best and worst field conditions — Irrigation pivot

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `wearPoints = min(5, h × wearFactor × 0.1 × weatherWearMultiplier)` | `machinery.ts#applyMachineWear:232` | source-verified |
| Mud ×2.5 / frozen ×1.6 / forced ×1.5 | `machinery.ts#weatherWearMultiplier:152` | source-verified |
| Grounding at 40; 12 L/h pump burn from 100 L tank | `machinery.ts:509,578,1280`; `catalogFuelStamp:149` | source-verified |

## Complete trace
- **Public tool/action:** irrigation activation with traffic override.
- **Registration/availability:** shared `machine-capability.ts` gates.
- **Handler:** grounds sub-40 units; pump burn at 12 L/h.
- **Engine mutation:** `applyMachineWear` writes condition/hours; tank debited with 5 L reserve.
- **Scheduler/Night:** `machinery-system.ts:328-426`.
- **Persisted state/invariants:** condition/hours/fuel persist.
- **Observation/alert:** `infrastructure.machines` publishes mud hours/grounded.
- **Ledger/NAV:** wear→repairs; pump fuel→yard quote.
- **Evidence class:** source-verified.
