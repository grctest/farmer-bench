# 04 — Best and worst field conditions

## Scope

Confirm weather/wear multipliers (mud ×2.5, frozen ×1.6, forced ×1.5; cold-season wear
factor 4 vs 0.5), that grounding and work-rate read persisted condition, that
trafficability and its reason reach `buildObservation`, and that a mulcher pass on saturated,
frozen or stony ground is penalised while a dry stand with biomass is rewarded.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Mud ×2.5, frozen ×1.6, forced ×1.5 | Pass | source-verified | `engine/machinery.ts#weatherWearMultiplier` 166–187 (`MUD_WEAR_MULTIPLIER 2.5`, `FROZEN_WEAR_MULTIPLIER 1.6`, `FORCED_WORK_WEAR_MULTIPLIER 1.5`) |
| Cold-season wear factor 4 vs in-season 0.5 | Pass | source-verified | `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:154`); `wearFactor = (freezing ? 4 : 0.5) × …` (`machinery-system.ts:470–474`) |
| `wearFactor` applied with weather multiplier in one write | Pass | source-verified | `applyMachineWear` `machinery.ts:252–286` |
| Grounding and rate read persisted condition | Pass | source-verified | `machineGrounded` (`condition < 40`) `machinery.ts:767`; `machineWorkRateFactor` (`machinery.ts:362–373`) — read from `machine.condition` at `scheduler/index.ts:1126` and `machinery-system.ts:343` |
| Trafficability gate on order creation | Pass | source-verified | `workWindowGateForOrder` with `operation → 'outdoor'` (`work-windows.ts:331–353`), called at `registry-work-orders.ts:1097–1108`; `trafficOverride` bypass |
| Mid-tick frozen-ground pause | Pass | source-verified | `scheduler/index.ts` frozen-ground pause; `workWeatherContext` and `frozen` handling in `machinery-system.ts:290–430` |
| Trafficability reason reaches `buildObservation` | Pass | source-verified | `observe-views.ts:5429` publishes `trafficabilityReason: soilTrafficabilityReason(field.soil)` and `workWearMultiplier`/`terrainFuelUpliftPct`, using `weatherWearMultiplier` (`observe-views.ts:5431–5442`) |
| Mulch poor-condition penalties | Pass | source-verified | `crop-operations.ts:2150–2200`: saturated ×0.8 (compaction +0.05), frozen ×0.75 (+0.03), stone load ≥2 ×0.85; emits `MULCH_POOR_CONDITION` notice |
| Cover termination rewards biomass | Pass | source-verified | `applyCoverTermination` `crop-operations.ts:1496–1571`; N credit from biomass (cover_mix 38 lb/ac × biomass fraction), residue += biomass × 0.6 |
| Termination before biomass accrual | Pass (consequential) | source-verified | cover_mix N credit scales with `biomassFraction` (`crop-operations.ts:1527–1536`); intercrop requires `INTERCROP_MIN_TERMINATION_AGE_DAYS = 30` (`intercropping.ts:442–444`) |
| Worst ground forces a refusal | Pass | source-verified | untrafficable ground refuses order creation unless `trafficOverride: true`, which prices ×1.5 wear and +0.1 fuel (`machineFuelBurnL`/`terrainFuelUplift`) |

## End-to-end trace

- **Exposed:** `get_field_status` / `get_observation` publish `trafficable`,
  `trafficabilityReason`, `residueKgHa`, `soilNitrogenKgHa`, `workWearMultiplier` and
  `terrainFuelUpliftPct`; `manage_work_windows` reports the consolidated window.
- **Reachable:** the agent reads the field, sees `trafficabilityReason`, and either waits
  or sets `trafficOverride`.
- **Executed:** order creation passes the gate; the scheduler and machinery tick charge
  wear/fuel using the same `workWeatherContext`.
- **Effective:** `applyFieldOperationCompletion`'s `mulch` branch reduces residue by the
  condition factor and adds compaction; `applyCoverTermination` adds N and residue from the
  stand biomass.
- **Observable:** `MULCH_POOR_CONDITION`, `FROZEN_GROUND`, `MACHINE_GROUNDED` notices name
  the cause; the mulch carry alert (`observe-alerts.ts:1444–1462`) reports whether the next
  season's +2.5% leg is still eligible.
- **Settled / durable:** all on persisted field and machine state; survives `runTick`.

## Findings

None specific to field conditions.

## Outcome

Best/worst-condition physics are present and disclosed. Stage is functional.
