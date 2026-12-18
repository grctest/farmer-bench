# Stage 4: Best and worst field conditions

**Stage verdict: Fully functional.** Evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_field_status`/`buildObservation` publish trafficability, stone class/ceiling and bruise risk |
| Reachable | PASS | conditions derive from persisted field soil/weather, not caller labels |
| Executed | PASS | Night wear pass reads weather context; scheduler freezes/pauses untrafficable ground |
| Effective | PASS | mud ×2.5, frozen ×1.6, forced ×1.5 wear; cold-season factor 4 vs 0.5; rate/grounding read persisted condition |
| Observable and recoverable | PASS | `FROZEN_GROUND`, `STONE_PICK_POOR_CONDITION`, `manage_work_windows` hint |
| Settled and durable | PASS | condition/resale written via `withRecomputedResale`; notices once per id |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tool/action/schema:** read-only field observation via `buildObservation` (`observe.ts` line 4013) and the status tools that project it; no separate "conditions" action.
- **Registration/availability:** observation tools are phase `*` and provider-visible; `availableToolsForState` admits them.
- **Handler/engine mutation:**
  - `weatherWearMultiplier` (`machinery.ts` line 179) returns 2.5 for water fraction ≥0.85 (`MUD_WEAR_WATER_FRACTION` line 159), 1.6 when freezing or temperature <2 °C (`FROZEN_WORK_TEMPERATURE_C` line 161), and multiplies by `FORCED_WORK_WEAR_MULTIPLIER = 1.5` (line 173) when `trafficOverride` is set. `terrainFuelUplift` (line 205) mirrors these as +0.15/+0.05/+0.10.
  - Night pass in `createMachinerySystem` (`machinery-system.ts` lines 360–367) builds `workWeatherContext` from field soil and weather; `freezing = isFreezingSeason(day, temperatureC)`; `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5) × (1 + fuelQualityUpliftPct(machine))` (lines 438–440) with `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts` line 167). `applyMachineWear` (line 265) applies `min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overloadUplift))`.
  - `machineWorkRateFactor` (line 375): 1 at condition ≥70, `0.8 + ((condition−40)/30)×0.1` for 40–69, 0 below `GROUNDED_CONDITION = 40` (line 651); `machineGrounded` (line 722) reads persisted `condition`.
  - Frozen-after-booking is paused, not worn harder: `soilTrafficabilityReason(field.soil) === 'frozen'` → `frozenPaused` and `pauseWorkOrder(...'frozen_ground'...)` with `FROZEN_GROUND` notice (`machinery-system.ts` lines 295–304, 532–540, 626–636). A disclosed `trafficOverride` opts into the ×1.5 forced wear.
  - Stone conditions: `applyFieldOperationCompletion` (`crop-operations.ts` lines 2052–2101) adds compaction 0.05 saturated / 0.03 frozen and posts `STONE_PICK_POOR_CONDITION` with `enablingTool: 'manage_work_windows'`.
- **Scheduler/Night caller:** `createMachinerySystem` (as above); `scheduler/index.ts` posts work-order fuel/wear with `weatherWearMultiplier` (lines 2568–2577).
- **Persisted state/invariants:** `field.stoneLoad`, `field.compaction`, `field.soil.saturation/temperatureC`, `machine.condition`, `machine.mudWorkHours`, `machine.weatherWearDeltaPct`; invariants after tick/invoke.
- **Observation/alert:** `soilTrafficabilityReason` reaches observation (`observe-views.ts` lines 2391, 3536); stone class/ceiling/brush risk before and after pick (lines 3464–3479) are visible before commitment.
- **Ledger/NAV settlement:** no direct money; wear recomputes resale via `withRecomputedResale` (`machinery.ts` line 561).

## Entity-specific checks

- ×2.5 mud / ×1.6 frozen / ×1.5 forced — **PASS** (constants and `weatherWearMultiplier`).
- Cold-season wearFactor 4 vs 0.5 in season — **PASS** (night pass line 439).
- `machineGrounded` and `machineWorkRateFactor` use persisted condition — **PASS** (though the picker's own condition is not consulted for `stone_pick` rate — see ST-RATE-IMPLEMENT in Stage 3; grounding *does* consult the picker via `workingMachineId`).
- `isTrafficable`/`soilTrafficabilityReason` and stone class reach `buildObservation` before the agent commits — **PASS** (`observe-views.ts` lines 3464–3479 and 3536).
- Deeply compacted/stony-beyond-capacity worst case: stone class 0–3 bounded and ceiling gate refuses uneconomic passes; `soilGradingQualityFactor` applies a fixed class ceiling that picking cannot lift (enterprise-economics doc line 55) — **PASS** as intended scope.

## Findings

None stage-specific.

## Resolved since prior audit

No prior stage-4 finding. Cold-exposure cap fix is recorded in Stage 9 and findings-and-fixes.md.

Back to the [pack index](README.md).
