# Stage 4: Best and worst field conditions

**Stage verdict: Fully functional.** Evidence classes: **source-verified**, **committed-artifact**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_field_status`/`get_observation` publish trafficability, stand stage and a 7-day forecast band before any commitment. |
| Reachable | PASS | Work-order `trafficOverride` is the only way onto untrafficable ground; default gate pauses with `FROZEN_GROUND` notice. |
| Executed | PASS | `weatherWearMultiplier` and `terrainFuelUplift` are called inside the Night wear/fuel pass (`machinery-system.ts` lines 360–440). |
| Effective | PASS | Mud ×2.5, frozen ×1.6, forced ×1.5; cold-season wearFactor 4 vs 0.5 in season; condition-based rate and grounding are persisted. |
| Observable and recoverable | PASS | `FROZEN_GROUND`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW`, `MACHINE_COLD_EXPOSURE` notices with enabling tools; `capacityTruthView` explains `governingConstraint`. |
| Settled and durable | PASS | Condition and resale written atomically via `withRecomputedResale`; fuel tank draw persisted; post-invoke invariants hold. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; multipliers verified by source arithmetic. |

## Complete trace

- **Public tool/action & schema:** `get_field_status` (`observability.ts`, order 1.5), `get_observation`, `manage_work_windows` (`work-windows.ts`), work-order creation with optional `trafficOverride` (`scheduler#Work orders`). Schemas generated with alias normalization.
- **Registration / availability:** read tools are phase `'*'`; work-window tool at order 108; trafficOverride is a validated effect on work orders.
- **Handler / scheduler call:** `createMachinerySystem.run` (`machinery-system.ts` line 264) resolves `workWeatherContext` from field soil + weather (line 360), computes `freezing = isFreezingSeason(day, temperatureC)` (line 367), and computes `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5) * (1 + fuelQualityUpliftPct(machine))` (line 438).
- **Engine math (source-verified):** `weatherWearMultiplier` (`machinery.ts` line 179): mud waterFraction ≥ 0.85 → 2.5, frozen temperature < 2 °C → 1.6, multiplied by 1.5 when `trafficOverride` is true; `terrainFuelUplift` (line 205): 0.15 mud / 0.05 frozen / +0.1 forced. `COLD_WEAR_MULTIPLIER = 4` (line 167); in-season factor 0.5. `machineWorkRateFactor` (line 375): 1.0 at condition ≥ 70, linear 0.8–0.9 for 40–69, 0 below `GROUNDED_CONDITION = 40`; `machineGrounded` (line 722) reads persisted condition. `applyMachineWear` (line 265) persists hours, condition and recomputed resale.
- **Persisted state / invariants:** `lastProgressHours`/`lastProgressTick` on orders; machine condition/engineHours/fuelTankL; `assertStateInvariants` post-invoke.
- **Observation / alert:** `buildObservation` publishes per-field `trafficable`, `trafficabilityReason`, stand `stage` and `forecastBand`; `assessWorkWindow` emits `LIGHTNING_WINDOW`/`SMOKE_RESTRICTED`/`TRAFFICABILITY`/`OK`; `capacityTruthView` reports `governingConstraint` of `implement|tractor|crop-scope|fuel-buffer|crew|machine`.
- **Ledger / NAV:** mud/frozen wear persists a lower condition and resale; extra fuel posted through `postWorkOrderCosts`/machinery ledger; no caller-set wear or fuel value is trusted.

## Entity-specific checks

- Best case: dry, trafficable alfalfa/cover stand cut just before the premium window with a dry 3-day forecast → `forageCutWindow.canCut` true, multiplier 1, wearFactor 0.5, rate factor per condition.
- Worst case: mud → 2.5× wear; frost → 1.6× wear plus 4× cold-season wearFactor and a `FROZEN_GROUND` pause unless `trafficOverride`; rain on windrow → `rainHits` and the 0.85 price haircut (stage 10); forced pass → extra 1.5× wear / 0.1 fuel uplift.
- Trafficability, stand stage and the forecast all reach `buildObservation` before the agent commits (`observe.ts` line 568–595 and field-observation block).
- `machineGrounded`/`machineWorkRateFactor` use persisted condition, never a caller label.

## Findings

None at this stage. Back to the [pack index](README.md).
