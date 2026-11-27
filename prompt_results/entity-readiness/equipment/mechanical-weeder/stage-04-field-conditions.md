# Stage 4 — Best and worst field conditions

**Gate result: Partially functional** (source-verified). The wear/grounding/phase math is live and uses persisted soil and weather, but the base observation does not expose the trafficability reason or weed stage that a weeder operator needs before committing.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| ×2.5 mud, ×1.6 frozen, ×1.5 forced wear | `MUD_WEAR_MULTIPLIER = 2.5` (`engine/machinery.ts:79`), `FROZEN_WEAR_MULTIPLIER = 1.6` (`81`), `FORCED_WORK_WEAR_MULTIPLIER = 1.5` (`89`); `weatherWearMultiplier` (`#weatherWearMultiplier`, 95-118) combines base × forced. Mud threshold `waterFraction >= 0.85` (75, 106-109); frozen `temperatureC < 2` (77, 101-105). | SV |
| Cold-season wearFactor 2 vs in-season 0.5 | `COLD_WEAR_MULTIPLIER = 2` (`machinery.ts:83`); `wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5` (`engine/machinery-system.ts:218`); passed to `applyMachineWear` (`232, 249`) which computes `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` (`machinery.ts#applyMachineWear`, 175-198) | SV |
| Persisted condition drives grounding and rate | `machineGrounded` uses `condition < GROUNDED_CONDITION = 40` (`machinery.ts#machineGrounded`, 401-403; constant 332); `machineWorkRateFactor` 1 at ≥70, 0.8 at 40, interpolated 0.8–0.9 for 40–69 (`machinery.ts#machineWorkRateFactor`, 214-221); grounded machines are refused by `machineCapabilityVerdict` (`machine-capability.ts:81-92`) | SV |
| Trafficability and weed pressure reach state before work | `soilTrafficabilityReason` returns `frozen` below 2 °C or `saturated` above water/WFPS thresholds (`engine/soil.ts#soilTrafficabilityReason`, 462-472); `isTrafficable` (`soil.ts:630-632`); agronomy writes `field.trafficable` each tick from that reason (`engine/agronomy.ts:780-789, 872-881`). Scheduler pauses non-trafficable orders (`scheduler/index.ts:549-565`) unless `trafficOverride` is set (`#trafficOverrideFor`, 361-367), in which case forced wear/fuel apply (`forcedWorkWeatherContext`, 1180-1200). | SV |
| Worst-case consequences | Forced/large-weed passes raise seedbank by ×1.05+0.02 and add `sprayDamage` (`engine/crop-operations.ts#applyFieldOperationCompletion`, 1063-1079); `mechanicalSeedbankAfter` (`application-constraints.ts#mechanicalSeedbankAfter`, 771-787); crusting/frost affect emergence separately (`timing-curves.ts` helpers cited in `lat.md/crops.md`). | SV |
| Observation of conditions before committing | `buildObservation` emits work-order/fuel/logistics views and alerts (`engine/observe.ts:127-189`), but has **no** `weedSeedbank`, weed stage, or `soilTrafficabilityReason` field. Weed state is exposed only by `get_field_status` (`tools/registry/observability.ts:306`) and trafficability by `manage_work_windows`/`get_soil_status`. Cold-start/mud alerts are in `engine/observe-alerts.ts:919-950`. → MW-25-09 | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | `scout_field` (`tools/registry/field-work.ts:393+`) accepts `fieldId`, `zoneId`; `get_field_status` (`tools/registry/observability.ts:185+`) and `get_soil_status` (`976+`); `start_work_order` with `trafficOverride` boolean (`registry.ts` schema key list). |
| Registration / availability predicate | All are phase `M/A/E` or `*`, registered once via `TOOL_REGISTRY` (`registry.ts:113-193`); `get_observation` is the compact view rebuilt each round. |
| Handler | `scout_field.invoke` reads `field.weedSeedbank` and noise (`field-work.ts:427-455, 527-624`); `get_field_status` projects raw field state (`observability.ts:290-315`). |
| Engine mutation | None at this stage; conditions are read-only until a work order completes and `applyFieldOperationCompletion` mutates `field.weedSeedbank`/`sprayDamage`. |
| Scheduler / Night caller | `createMachinerySystem.run` builds `workWeatherContext` (`machinery-system.ts#workWeatherContext`, 97-140) from persisted soil plus `weatherForRunDay`, and applies wear/fuel to machines with `lastProgressTick === clock.ticks` (`machinery-system.ts:159-260`). |
| Persisted state / invariants | `field.soil.temperatureC/waterMm/fieldCapacityMm`, `field.trafficable`, `field.weedSeedbank`, `machine.condition`, `machine.mudWorkHours`, `machine.weatherWearDeltaPct` (`machinery.ts:45-54` seam) survive ticks; `assertStateInvariants` checks soil/field bounds and machine condition non-negativity. |
| Observation / alert | `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`, `FUEL_RESERVE_LOW`, mud-work alerts (`machinery-system.ts:867-952`, `observe-alerts.ts:919-950`). **No base-observation weed/trafficability readout** (MW-25-05). |
| Ledger / NAV settlement | Wear and forced-work fuel post through `postWorkOrderCosts` (`scheduler/index.ts:1212-1260`); condition loss flows to resale via `withRecomputedResale` (`machinery.ts#withRecomputedResale`, 286-298) and NAV (`scoring.ts:461-464`). |
| Source symbols | `machinery.ts#weatherWearMultiplier`, `#applyMachineWear`, `#machineGrounded`, `#machineWorkRateFactor`; `machinery-system.ts#workWeatherContext`, `#createMachinerySystem`; `soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `application-constraints.ts#weedStageFromSeedbank`, `#mechanicalSeedbankAfter`. |

## Gate assessment

- **Exposed / Reachable** — pass.
- **Executed** — pass: weather/soil inputs are read from state, not caller labels, and wear math runs on live ticks.
- **Effective** — pass: condition, grounding and weed-stage consequences are consequential.
- **Observable and recoverable** — partial: dedicated tools exist, but `buildObservation` omits weed pressure and trafficability reason (MW-25-09); the cold-start alert is mis-scaled (MW-25-05 in stage 9).
- **Settled and durable / Repeatable** — source-wired; not runtime-verified.

**Evidence class: source-verified.**
