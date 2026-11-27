# Stage 3 — Best and worst field conditions (second grain truck)

Mud, frost and forced-work multipliers are live in the shared wear model; this stage reports the entity's actual fuel/ground path.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Weather multiplier | source-verified | `engine/machinery.ts:131-175` mud ≥0.85 water → ×2.5, frozen <2 °C → ×1.6, forced override ×1.5; `applyMachineWear` (`:232-255`) computes `min(5, hours*wearFactor*0.1*multiplier)`. |
| Grounding | source-verified | `engine/machinery.ts:508-509,578-580` `GROUNDED_CONDITION=40`; `machineWorkRateFactor` (`:286-293`) returns 0 below 40; the Night tick pauses grounded orders (`machinery-system.ts:436-447`). |
| Cold wear | source-verified | `engine/machinery.ts:140` `COLD_WEAR_MULTIPLIER=2` vs warm 0.5 at `machinery-system.ts:382`; the weather context comes from `workWeatherContext` (`:113-140`). |
| Distance fuel | source-verified | `engine/machinery-system.ts:624-655` uses published `fuel_l_per_km=0.35` with `haulDistanceKmForDest` (18/28/42 km) and terrain uplift (`machinery.ts:177-197`). See dist-fuel. |

## Complete trace

- **Executed** — work orders carry `trafficOverride`; weather is read from field soil and run-day weather.
- **Effective** — condition, `mudWorkHours`, `weatherWearDeltaPct` and fuel burn are persisted.
- **Observable** — status exposes `mudWorkHours`/`weatherWearDeltaPct` (`machinery.ts:825-826`).
- **Recoverable** — grounded/frozen orders pause with `MACHINE_GROUNDED`/`FROZEN_GROUND` notices naming the enabling tool.

## Stage verdict: **Partially functional**

Applicable findings: dist-fuel.

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.
