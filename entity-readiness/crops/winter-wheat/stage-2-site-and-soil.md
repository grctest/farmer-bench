# Stage 2 — Site and soil: best and worst ground

**Verdict: Fully functional.** Every named soil/trafficability/rotation signal is read by live code and published by `get_field_status` before the agent commits. The one caveat is that the `year_offset` harvest and winterkill observability gaps are cross-cutting (WW-01, WW-02), not soil defects.

Persona/frame: seed `ww-audit-2026`, `standard`, horizon 730 days, runtime not re-probed. Evidence classes as labelled.

## Evidence matrix

| Claim | Evidence | Class | Gate | Result |
|---|---|---|---|---|
| Texture drives field capacity / wilting point / infiltration / conductivity | `src/farmbench/engine/soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#infiltrationCapacityMm`, `#hydraulicConductivityMmPerHour` (called in `agronomy.ts#createAgronomySystem`) | source-verified; committed-artifact `lat.md/crops.md:9-11` | Effective | pass |
| `phQualityFactor` reaches grading | `soil.ts#phQualityFactor` → `crop-completion.ts#harvestQualityOverlay` soil grading factor | source-verified | Effective | pass |
| `isTrafficable` / `soilTrafficabilityReason` gate and explain fieldwork | `soil.ts#isTrafficable`, `#soilTrafficabilityReason`; published at `observability.ts:253,269`; enforced in `registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified | Reachable + Observable | pass |
| Compaction, stone load, per-field rain/hail variation shown before commit | `observability.ts:270-280` (`stoneLoad`, `compaction`, `rainMmLast24h/48h`), `weather.ts#fieldWeather`, `spatial/weather-field.ts#hailSwathForDay`, `hailDamageForField` published at `observability.ts:300` | source-verified | Observable | pass |
| Soil-class yield multiplier consumed at planting | `crop-completion.ts#applyCropWorkOrderCompletion:489` (`soilClassYieldMultiplier`) | source-verified | Effective | pass |
| `MULCH_BONUS_CROPS` includes winter wheat and reaches soil state | `timing-curves.ts#MULCH_BONUS_CROPS:825-833` → `crop-completion.ts:566-574` (`establishmentBonusPct`), plus `crop-operations.ts#applyFieldOperationCompletion` residue retention | source-verified | Effective | pass |
| Preceding wheat raises pathogen pressure; favourable rotation returns bonus | `crop-quality.ts#rotationPathogenPressure:567-589`, `#refinedRotationQualityFactor:330-361`, `ROTATION_INTERVAL_YEARS.winter_wheat = 1:525-540`; note pressure is keyed to the *evaluated* crop, not the predecessor | source-verified | Effective | pass with caveat |
| Stubble flag changes residue handling at harvest | `winter_wheat.json:72` flag only; residue handled generically via `crop-operations.ts` and `harvest-logistics.ts#setStrawFate` — the specific flag is not read (WW-05) | source-verified | Executed | fail (WW-05) |
| Frost-heave / winterkill exposure visible | `observability.ts:301` (`frostDamagePct`), `timing-curves.ts#frostKillFactor`, `agronomy.ts:348` frost gate; no dedicated frost-heave readout | source-verified | Observable | partial |

## Full trace

**Public tool/action + exact schema.** `get_field_status` (observe, `*`) with `field_ids[]`/`field_id` and `include_zones` publishes the whole soil block. `plant_field` (field_work, `*`) requires alternatives `field_id|fieldId`, `crop|cropId|crop_id`, `seed_units|seedUnits` (`registry.ts#REQUIRED_TOOL_ARGS:262-266`); optional `trafficOverride`, `machine_id`, `operator`. `set_tillage_system` (field_work) selects `no_till|strip_till|reduced|conventional|ridge` (`field-work.ts:1130`). (source-verified)

**Registration/availability predicate.** Single registry entries, uniqueness enforced at `registry.ts:432-441`; `providerVisibleTools():520` hides only placeholders; `availableToolsForState():498-504` plus `phase: '*'` keeps the reads reachable from the opening state. No inventory/cash/certification prerequisite hides `get_field_status`. (source-verified)

**Handler.** `observability.ts#getFieldStatus:191-374` projects `field.soil`, `field.soilClass`, drainage, `compaction`, `stoneLoad`, reasons. `registry-work-order-planting.ts#createPlantingWorkOrder` refuses an untrafficable field unless `trafficOverride` is booked; `tillage-policy.ts#tillagePolicyFor` selects the policy from `FieldState.tillageSystem`. (source-verified)

**Engine mutation.** `agronomy.ts#createAgronomySystem` settles water/temperature, denitrification (`soil.ts#dailyDenitrificationLossKgHa`), runoff and compaction, and writes `gddAccrued` (`agronomy.ts:882`). `crop-operations.ts#applyFieldOperationCompletion` applies residue retention on till passes and refuses `till` on `no_till` (`tillage-policy.ts:81`, `lat.md/crops.md:47` committed-artifact). (source-verified)

**Scheduler/Night caller.** `createStandardSystems` (`src/farmbench/engine/systems.ts:156-200`) registers `createSchedulerSystem` then `createAgronomySystem`; Night field passes also run via `labor-system.ts#runNightDomainPasses:583,1070` so owner-only farms still settle soil. (source-verified)

**Persisted state + invariants.** `FieldState` carries `soil`, `soilClass`, `compaction`, `stoneLoad`, `drainage`, `tillageSystem`, `cropStand` (`engine/state/field-state.ts`); `assertStateInvariants` validates stand planting dates and inventory (`state/invariants.ts:571-580,380-417`). `rotationPathogenPressure` consumes `field.fieldHistory` persisted in state. (source-verified)

**Observation/alert.** `observability.ts:253-310` publishes texture, pH, N/P/K, compaction, stone, WEIGHTED trafficability reason, rain, hail, frost and leaf-wetness before commitment. `observe-alerts.ts:945` surfaces mud-work hours with an enabling tool. (source-verified)

**Ledger/NAV settlement.** Soil N/P/K and structure condition carry signed NAV adjustments (`lat.md/finance.md`, `lat.md/land-water.md` committed-artifacts); field quality reaches `crop-completion.ts#harvestQualityOverlay` and therefore lot value at harvest. (source-verified + committed-artifact)

**Exact source symbols.** `soil.ts#isTrafficable`, `#soilTrafficabilityReason`, `#phQualityFactor`, `#nutrientMassBalance`, `#dailyDenitrificationLossKgHa`; `agronomy.ts#createAgronomySystem:629`, `#quarterlyCropGdd:542`; `crop-completion.ts:489,566-574`; `timing-curves.ts#MULCH_BONUS_CROPS:825`; `crop-quality.ts#refinedRotationQualityFactor:330`, `#rotationPathogenPressure:567`; `observability.ts:250-310`; `tillage-policy.ts#tillagePolicyFor`. (source-verified)

**Findings touching this stage.** WW-05 (High, stubble/straw residue), WW-02 (High, winterkill observability partial). See `findings-and-fixes.md`.
