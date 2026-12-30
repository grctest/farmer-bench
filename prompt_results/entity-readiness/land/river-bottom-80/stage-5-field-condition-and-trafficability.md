# Stage 5 — Field condition and trafficability

## Scope

Verify dry/drained vs waterlogged (> `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`), crusted/compacted/stony state; `isTrafficable`/`soilTrafficabilityReason`, `waterStress` (live `soil.ts` path), `updateSoilWithFlux`, `erosionLossKgHaPerYear`, `phosphorusPotassiumRunoffKgHa`, and frost-pocket/hail microclimate are read before work and published in `get_field_status`.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Trafficability threshold | `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` | `engine/soil.ts` line 404 | source-verified |
| Trafficability predicate/reason | `isTrafficable` (684), `soilTrafficabilityReason` (466) | `engine/soil.ts` | source-verified |
| Observation publication | `get_field_status` returns `trafficable`, `trafficabilityReason`, `waterFilledPoreSpace`, `stoneLoad`, `erosionLossKgHa` when known, soil water/temp, and `null` for absent metrics | `tools/registry/observability.ts#get_field_status`; `observe-views.ts` | source-verified |
| Water stress | `soil.ts#waterStress` (673) is called by `agronomy.ts` (`legacyWaterQuality`) | `engine/agronomy.ts` line 1982 | source-verified |
| Flux update | `updateSoilWithFlux` (521) called per quarter-day in agronomy | `engine/agronomy.ts` (agronomy-field-weather flow) | source-verified |
| Erosion | `erosionLossKgHaPerYear` (1246) called by `agronomy.ts` line 1541 | `engine/agronomy.ts` | source-verified |
| P/K runoff | `phosphorusPotassiumRunoffKgHa` (1435) called by `observe-views.ts` line 5622 | `engine/observe-views.ts` | source-verified |
| Microclimate | `get_field_microclimate` (phase `*`, read-only) returns per-field profile, local weather vs regional, work window; `set_field_microclimate` enabling tool | `tools/registry/observability.ts` line 2531; `scenario.ts#microclimateForIdentity` | source-verified |
| Work gating | field-work gate sets (`isTrafficable`, `soilTrafficabilityReason`) block work before commit | `engine/soil.ts`; scheduler gates | source-verified |
| Flood-risk setback (gated) | `fieldWaterSetbackCheck` turns a `flood_risk` 8 m water distance into a >20 mm irrigation runoff breach | `engine/water-rights.ts` lines 1456–1485; `field-work-irrigation-gates.ts` | source-verified |

## Trace

- **Public tools**: `get_field_status`, `get_field_microclimate`, `get_drainage_status`, `irrigate_field`, `spray_field`, `plant_field` (all gated by trafficability).
- **Scheduler**: agronomy tick applies flux and re-evaluates trafficable; work orders queue/refuse on state.
- **Mutation**: `updateSoilWithFlux` writes soil water/temperature/nutrients; status is computed from these on read.
- **Observation**: the trafficability reason is published (never hidden) as `trafficabilityReason`.
- **Ledger/NAV**: trafficability itself has no ledger posting; it gates work, and the resulting soil quality flows to NAV (stage 4).
- **Frost/hail**: microclimate profile exists for opening fields (`scenario.ts`), but an acquired parcel (`buy_land`/auction) has no persisted microclimate until `set_field_microclimate` is called — see RB-01 family (acquisition omits derived field state).

## Status

**Functional in source, with the acquisition gap.** All predicates and reads are live. The acquired `river_bottom_80` lacks persisted flood-risk feature/setback state (RB-01), so the flood-risk irrigation setback reads as `setback_unknown` instead of a breach. Runtime not re-probed.
