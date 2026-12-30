# 4. Best and worst field conditions

## Scope

Weather/soil wear and rate multipliers, grounding, trafficability, stone load, frost and compaction — and whether they reach the observation before the agent commits to a slow, expensive or damaging pass.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Mud ×2.5, frozen ×1.6, forced ×1.5 | `weatherWearMultiplier` (`src/farmbench/engine/machinery.ts` 166) uses `MUD_WEAR_MULTIPLIER = 2.5`, `FROZEN_WEAR_MULTIPLIER = 1.6`, `FORCED_WORK_WEAR_MULTIPLIER = 1.5` | source-verified | Pass |
| Cold-season wear 4 vs 0.5 in season | `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts` 154); Night wear pass chooses `freezing ? 4 : 0.5` (`machinery-system.ts` 471) | source-verified | Pass |
| Condition gates work rate | `machineWorkRateFactor` (`machinery.ts` 362): 1 at ≥70, linear 0.8→0.9 in 40–69, 0 below 40 | source-verified | Pass; used in `scheduler/index.ts` 1126 |
| Grounded below 40 | `GROUNDED_CONDITION = 40` (640), `machineGrounded` (767) | source-verified | Pass — `machineCapabilityVerdict` refuses `MACHINE_OUT_OF_SERVICE`; an active order is paused with `MACHINE_GROUNDED` |
| Trafficability gate | `createHarvestWorkOrder` `FIELD_NOT_TRAFFICABLE` (unless `trafficOverride`); `soilTrafficabilityReason`; `frozenPaused` in `createMachinerySystem` | source-verified | Pass — frozen non-trafficable ground pauses the order (`FROZEN_GROUND` notice) |
| Forced work priced | `trafficOverride` adds ×1.5 wear and +10 % fuel (`terrainFuelUplift`) | source-verified | Pass |
| Stone risk disclosed before lifting | `observe-alerts.ts` ~1816–1855 stone-load alert with `stoneBruiseRiskPct` and `stone-pick` remedy; `harvestQualityOverlay` computes potato bruise from `field.stoneLoad` (`crop-quality.ts` 948–966) | source-verified | Pass |
| Stone dockage applied at settlement | `stoneDockage` from `stoneBruiseDockagePct(stoneLoad) * stoneDockageSensitivityForCrop` (`crop-completion-harvest.ts` ~991–1002) | source-verified | Pass — reduces quantity and can cap grade |
| Frost risk reaches the booking | `harvestFrostOutcome` / `harvestFrostRefusal` (`src/farmbench/tools/harvest-gates.ts` 151/199); potato hardiness 2 °C (`weather.ts` 59) | source-verified | Pass — `FROST_RISK` refusal with `requiresOverride: true`; accepted override books `frostQualityRisk` |
| Trafficability/stone/frost published in `buildObservation` | `FieldObservation` (observe.ts ~1408–1631) `trafficable`, `stoneLoad`, `stoneBruiseRiskPct`, `trafficabilityReason`; `potatoFieldCureForecast` in `observe-views.ts` 5371 | source-verified | Pass |
| Compaction / water-filled pore space priced | `gradingFactor` `soilGradingQualityFactor({ compaction, deepCompaction, stoneLoad, ... })` (`crop-completion-harvest.ts` ~1004–1030) | source-verified | Pass |

## End-to-end trace

- **Public tool/action**: `get_field_status` (FieldObservation), `harvest_field` / `create_harvest_work_order`, `get_machinery_status`.
- **Schema**: harvest accepts `frostOverride`, `trafficOverride`.
- **Handler → engine**: `harvestGateOutcome` (harvest-gates.ts 306) runs trafficability, window and frost; `createHarvestWorkOrder` reads `field.stoneLoad` and calls `harvestQualityOverlay` / `harvestToInventory`.
- **Scheduler/Night**: `createMachinerySystem` computes `workWeatherContext` (waterFraction `waterMm/fieldCapacityMm`, soil temperature), pauses frozen-ground orders and applies the cold-season wear factor.
- **Persisted state**: `field.trafficable`, `field.stoneLoad`, `field.cropQuality`, `field.soil.temperatureC`; `machine.mudWorkHours`, `machine.weatherWearDeltaPct`, `machine.coldStartRiskPct`, `machine.appliedWearMultiplier`.
- **Observation/alert**: `buildObservation` field row (`trafficable`, `stoneLoad`, `stoneBruiseRiskPct`, `cureForecast`), stone-over-ceiling alert naming `stone_pick`, `FROZEN_GROUND` / `MACHINE_GROUNDED` notices.
- **Ledger/NAV**: wear lowers condition → `withRecomputedResale` → NAV; fuel uplift charged at the progressed tick.
- **Invariants**: condition bounded 0..100; weather multiplier maths covered by unit tests.

## Verdict

**Fully functional**. Best and worst field conditions are persisted, disclosed and consequential (wear, fuel, quality, quantity, refusal, pause).
