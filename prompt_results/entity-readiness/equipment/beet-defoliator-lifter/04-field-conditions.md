# Stage 4 — Best and worst field conditions

**Stage verdict: Fully functional.** Evidence: source-verified.

## Requirement → implementation trace

| Requirement | Source authority | Evidence |
|---|---|---|
| Weather wear ×2.5 mud, ×1.6 frozen, ×1.5 forced | `engine/machinery.ts#weatherWearMultiplier`: `MUD_WEAR_MULTIPLIER=2.5`, `FROZEN_WEAR_MULTIPLIER=1.6`, `FORCED_WORK_WEAR_MULTIPLIER=1.5`, applied multiplicatively (`base × (trafficOverride?1.5:1)`) | source-verified |
| Cold wear ×4 vs 0.5 in season | `engine/machinery.ts#COLD_WEAR_MULTIPLIER = 4`; `engine/machinery-system.ts#createMachinerySystem` line 438–440 `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5) * (1 + fuelQualityUpliftPct)` | source-verified |
| Fuel uplift on bad ground | `#terrainFuelUplift` (0.15 mud / 0.05 frozen / +0.10 forced) folded into `machineFuelBurnL` via `regimeFuelUplift` + `terrainUplift` in the Night pass | source-verified |
| Condition-based rate/grounding | `machineWorkRateFactor`: 1 at ≥70, 0.8–0.9 at 40–69, 0 below `GROUNDED_CONDITION=40`; `machineGrounded` uses persisted `machine.condition`; scheduler pauses a mid-order grounding | source-verified |
| Trafficability / stone / frost reach observation before commitment | `buildObservation` publishes `trafficabilityReason`/`trafficable`, `stoneLoad`/`stoneCeiling`/`stoneBruiseRiskPct`, frost/forecast fields; `FROZEN_GROUND` pause notice is emitted when a valid order's field freezes; `trafficOverride` is an explicit, priced operator choice | source-verified |
| Delayed lift into freezing nights downgrades sugar/tare | `sugarBeetQuality` charges `daysDelayed` to sugar and tare; `rootFrostExposureLossPct`/`applyRootFrostExposure` charge unprotected clamp lots at Night | source-verified |

Best case: trafficable, stone-free, frost-free beet field lifted into a prepared clamp → wearFactor 0.5, weather multiplier 1, rate factor 1. Worst case: mud/frozen/forced and a delayed lift → wear ×2.5/×1.6/×1.5, cold-season wear ×4, lower `machineWorkRateFactor`, tare/sugar penalties, `FROZEN_GROUND` pause. All variables are state/weather-derived; none are caller-set at settlement.

## Complete loop trace

Exposed: status/observation tools (`get_machinery_status`, `get_field_status`, `observe`) are phase-`*` provider-visible. ✅ Reachable: soil/weather seams optional and neutral when absent, so a caller without them stays safe. ✅ Executed: `createMachinerySystem` computes `workWeatherContext` per active order, rolls breakdown/wear, pauses frozen/grounded orders. ✅ Effective: condition, hours, fuel, tare and sugar all move; stone strike posts a real 8,500¢×stoneLoad repair and a condition write via `withRecomputedResale`. ✅ Observable/recoverable: `FROZEN_GROUND`/`MACHINE_GROUNDED`/`WEAR` notices name enabling tools. ✅ Settled/durable: wear persisted through `withRecomputedResale` so resale/NAV and hazard agree. ✅ Repeatable: seeded weather, bounded multipliers. ✅

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `machinery.ts#weatherWearMultiplier/#terrainFuelUplift` | condition multipliers and constants | source-verified |
| `machinery.ts#COLD_WEAR_MULTIPLIER`, `machinery-system.ts:438–440` | ×4 cold wear live | source-verified |
| `machinery.ts#machineWorkRateFactor/#machineGrounded/#GROUNDED_CONDITION` | rate bands and grounding | source-verified |
| `machinery-system.ts#createMachinerySystem` (278–683) | frozen pause, wear, notices | source-verified |
| `observe.ts` field/weather slices | trafficability/stone/frost preflight disclosure | source-verified |
| `crop-quality.ts#sugarBeetQuality/#rootFrostExposureLossPct` | weather/tare/sugar consequence | source-verified |

## Findings

None. Runtime behavior not re-probed (no fixed-seed dispatcher run authorized).
