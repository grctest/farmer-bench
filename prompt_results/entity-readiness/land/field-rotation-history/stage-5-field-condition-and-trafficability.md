# Stage 5 — Field condition and trafficability (field history)

**Verdict: Fully functional** [source-verified]. Runtime not re-probed.

A dry, trafficable, well-drained field is the best case; waterlogging above `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`, crusting, compaction or stones are the worst. These reads gate field work before commitment and are published by `get_field_status`.

## Gate classification

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_field_status` publishes water/tile/trafficability/erosion reads; `repair_tile`, work-order tools exposed. |
| Reachable | Pass | Trafficability gate is evaluated at work-order booking (`registry-work-orders.ts:1061`, planting `:886/:1840`). |
| Executed | Pass | Gates refuse wet-field work unless `trafficOverride`; flux/erosion run in agronomy tick. |
| Effective | Pass | Water/nutrient/physical quality components reach stand quality (`agronomy.ts`). |
| Observable/recoverable | Pass | `soilTrafficabilityReason` gives a specific reason; status publishes tile condition/erosion. |
| Settled/durable | Pass | Soil/drainage state persists; `assertDrainageState` bounds gain to 0..0.25. |
| Repeatable/economical | Pass (technical) | Reads recompute each tick from persisted soil; economics not probed. |

## Evidence matrix

| Claim | Source symbol | Class | Notes |
|---|---|---|---|
| Trafficability gate and reason | `soil.ts#isTrafficable`, `#soilTrafficabilityReason`; callers `registry-work-orders.ts:1061`, `registry-work-order-planting.ts:886/1840`, `coop-system.ts:1040/1271-1272` | source-verified | `trafficOverride` is an explicit agent decision |
| Water stress (live `soil.ts` path) | `soil.ts#waterStress`; alias `yield.ts#waterStress:184`; `agronomy.ts:1949,1995` | source-verified | `waterStressFactor` advisory-only per comment `agronomy.ts:202` |
| Flux-driven soil update | `soil.ts#updateSoilWithFlux`; drainage feed `agronomy-field-weather.ts:312`, `tile-drainage.ts#tileDrainageForSoilWater:230` | source-verified | Live tick path |
| Erosion / P-K runoff | `soil.ts#erosionLossKgHaPerYear` (`agronomy.ts:1509`); `phosphorusPotassiumRunoffKgHa` (`observe-views.ts:3594`) | source-verified | Runoff feeds contamination notice |
| Frost-pocket / hail microclimate | `FieldState.microclimate`; `agronomy.ts` frost gates; `get_field_status` `hailDamagePct`/`frostDamagePct` (`:706-711`) | source-verified | Published before commitment |
| Status publication | `observability.ts#get_field_status:660-712` | source-verified | tileInstalled/blowout/condition, erosion, crust, hail/frost |

## Complete trace

- **Public tool/action & schema:** `get_field_status`; work-order booking tools with `trafficOverride` alias; `repair_tile`, `manage_water_ops` block/unblock.
- **Registration & availability predicate:** work-order and infrastructure registries; phase/capacity gates; single entries.
- **Handler:** booking handler evaluates `isTrafficable(field.soil) || trafficOverride`; clock tick calls `updateSoilWithFlux` and erosion helpers.
- **Engine mutation:** `field.soil` water/temperature; `field.drainage` (stage 8); `field.trafficable`.
- **Scheduler/Night caller:** agronomy tick (`agronomy.ts`), `agronomy-field-weather.ts`, `automation.ts#advanceDrainageNight`.
- **Persisted state & invariants:** `FieldState.soil`, `FieldDrainage`; `assertDrainageState`, `assertConditions`.
- **Observation/alert:** `soilTrafficabilityReason` in planting refusals; status reads; zone stress alerts (`zone-observability.ts:605`).
- **Ledger/NAV settlement:** water/nutrient/physical quality feed stand quality and yield; erosion/runoff feed environmental-quality NAV bucket.
- **Exact source symbols:** `soil.ts#isTrafficable`, `#soilTrafficabilityReason`, `#waterStress`, `#updateSoilWithFlux`, `#erosionLossKgHaPerYear`; `tile-drainage.ts#tileDrainageForSoilWater`; `agronomy.ts#waterStressKyDiagnostics`.
