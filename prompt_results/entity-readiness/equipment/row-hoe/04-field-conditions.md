# 4. Best and worst field conditions

## Scope anchor

Best ground is trafficable row crop with aligned rows, dry soil and small weeds;
worst is mud, frost, crusted soil, misaligned rows, a closed canopy, or a forced
pass through a trafficability gate. `weatherWearMultiplier` applies ×2.5 mud,
×1.6 frozen and ×1.5 forced, with cold-season `wearFactor` 4 against 0.5 in
season; `machineGrounded`/`machineWorkRateFactor` use persisted condition;
`isTrafficable`/`soilTrafficabilityReason`, row spacing and weed stage reach
`buildObservation` before commit.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Weather wear multipliers | `engine/machinery.ts#weatherWearMultiplier` (line 166) | Mud (`waterFraction ≥ 0.85`) → 2.5; frozen (`freezing` flag or `temperatureC < 2`) → 1.6; `trafficOverride` multiplies the base ×1.5. `weatherWearMultiplier(undefined)` = 1. | source-verified |
| Cold-season wear | `engine/machinery-system.ts#createMachinerySystem` (line 470); `machinery.ts#COLD_WEAR_MULTIPLIER` = 4 | `wearFactor = (freezing ? 4 : 0.5) × (1 + fuelQualityUplift) × (1 + foulingUplift)`; freezing from `isFreezingSeason(day, temperatureC)`. Row hoe has no tank, so freezing uses the calendar/temperature verdict. | source-verified |
| Forced trafficability | `weatherWearMultiplier` + `terrainFuelUplift`; `field.trafficOverride` | Forced work adds ×1.5 wear and +0.10 fuel uplift; a non-overridden frozen field is paused (not worn) in the Night pass (`frozenPaused` set, `NOTICE-FROZEN-GROUND`). | source-verified |
| Grounded / rate band | `machinery.ts#machineGrounded` (767), `#machineWorkRateFactor` (362), `GROUNDED_CONDITION` = 40 | `<40` → grounded and rate 0; `40-69` → `0.8 + ((c−40)/30)×0.1` (0.8–0.9); `≥70` → 1.0. Driven by persisted `condition`. | source-verified |
| Trafficability | `engine/soil.ts#isTrafficable` / `#soilTrafficabilityReason`; `createMachinerySystem` frozen pause | Wet/frozen fields are refused or paused before wear; `field.status` read in observation (`get_field_status`) exposes the reason. | source-verified |
| Row spacing / stage observation | `engine/observe-views.ts` lines 5564-5595 | `weedStage`, bounded `weedPressure` (0.25/0.6/0.9), `rowCrop`, `rowSpacingM`, `hoeInjuryRisk`, and `weedControl.nextEnablingTool: 'start_work_order'`/`activationTool: 'activate_work_order'` (absent when stage large). | source-verified |
| Activation gates | `tools/registry-work-order-activation.ts` lines 898-990 | Closed canopy → `CANOPY_CLOSED`; row spacing < 0.3 → `ROW_SPACING_MISMATCH`; seedbank < 0.1 → `WEED_PRESSURE_BELOW_THRESHOLD` (`scout_field`); large weeds → `WEED_TOO_LARGE_FOR_MECHANICAL`; non-row crop → `HOE_NON_ROW_CROP`. | source-verified |
| Crusted soil | `engine/soil.ts` crusting + `machinePhysicsForOrder` | Crusting raises draft/pass resistance; not a hoe-specific refusal. | source-verified |
| Weather context per worked field | `machinery-system.ts#workWeatherContext` (line 370) | Derives water fraction/temperature for the specific field; the same context feeds `applyMachineWear` and `terrainFuelUplift`. | source-verified |

## End-to-end trace

`get_field_status` (observation) discloses trafficability, weed stage, row crop
flag, row spacing and injury risk → `start_work_order('weed')` → activation gates
(closed canopy, row spacing, seedbank, large weed, non-row) → scheduler advance →
Night `createMachinerySystem` computes `weatherWearMultiplier` + cold-season
`wearFactor` and calls `applyMachineWear` with the field weather context.

## Verdict

**Fully functional (source-verified)** for condition gates and weather-scaled
wear. Row-width matching beyond the 0.3 m floor is only a partial mechanic
(F-03).

