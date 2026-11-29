# Stage 3 — Best and worst field conditions — Combine (used class 7)

**Stage verdict: Fully functional (source-verified).** Condition multipliers are consumed by real wear/grounding/fuel, not notices.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `wearPoints = min(5, h × wearFactor × 0.1 × weatherWearMultiplier)` | `machinery.ts#applyMachineWear:232` | source-verified |
| Mud ≥0.85 ×2.5, frozen <2 °C ×1.6, forced ×1.5 | `machinery.ts#weatherWearMultiplier:152` | source-verified |
| `GROUNDED_CONDITION = 40` stops work; 32 L/h debited | `machinery.ts:509`, `#machineGrounded:578`, `#machineFuelBurnL:1280` | source-verified |
| Rock ingestion 25,000¢ + 2 downtime days | `machinery.ts` rock-damage seam; Night hazard roll | source-verified |

## Complete trace
- **Public tool/action:** `start_work_order`/`activate_work_order` with optional `trafficOverride` (a chosen, disclosed consequence).
- **Registration/availability:** `field-work-irrigation-gates`-style shared checks; traffic override is caller-flagged, not hidden.
- **Handler:** `activate_work_order` binds machine; `machine-capability.ts` grounds sub-40 units.
- **Engine mutation:** `applyMachineWear` writes condition/hours/`mudWorkHours`/`weatherWearDeltaPct`; `fuelBurnAgainstReserve` debits tank with 5 L reserve.
- **Scheduler/Night:** `machinery-system.ts:328-426` applies tank draw and wear; `:525` odometer.
- **Persisted state/invariants:** `machine.condition`, `engineHours`, `fuelTankL`, `mudWorkHours`; invariants hold across tick.
- **Observation/alert:** `buildObservation` `infrastructure.machines` publishes `mudWorkHours`, `condition`, `grounded`, `coldStartRiskPct`.
- **Ledger/NAV:** wear → `repairs`/`cash`; fuel → yard diesel quote; no caller price.
- **Evidence class:** source-verified.
