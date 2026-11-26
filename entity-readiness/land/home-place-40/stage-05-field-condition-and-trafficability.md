# Stage 05 — Field condition and trafficability

Entity: **home place 40** (`home_place_40`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Fully functional**. Stage-specific findings: F-03.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION=0.85 | `engine/soil.ts#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` | source-verified | PASS |
| 2 | isTrafficable/soilTrafficabilityReason/waterStress live | `engine/soil.ts (named symbols); agronomy.ts#isTrafficable` | source-verified | PASS |
| 3 | updateSoilWithFlux/erosionLossKgHaPerYear/phosphorusPotassiumRunoffKgHa live | `engine/soil.ts; agronomy-field-weather.ts; observe-views.ts` | source-verified | PASS |
| 4 | Condition published in get_field_status | `tools/registry/observability.ts#get_field_status` | source-verified | PASS |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: get_field_status (observe, *); work-order tools gated by trafficability.
2. Schema: field_id/fieldId aliases; include_zones.
3. Availability: trafficability gate in work-order activation.
4. Handler: field-work/marketry handlers read soil state before committing work.
5. Engine mutation: soil water/flux and erosion state.
6. Scheduler/Night: agronomy-field-weather.ts#updateSoilWithFlux nightly.
7. Observation: waterFilledPoreSpace, trafficabilityReason, stoneLoad, compaction in field status.
8. Ledger/NAV: erosion/runoff affect soil quality only through persisted soil state.
9. Invariants: field soil bounds checked.

## Entity-specific notes
buy_land(home_place_40) -> ALREADY_HELD; sell_land -> VALIDATION_ERROR (not owned). home_yard is read by water-rights.ts#parcelSupportsIrrigation; shed/hopper are catalog-only labels.
The flood_risk label does not add a separate trafficability penalty (F-03).

## Stage findings

- **F-03** (High) — Parcel feature labels flood_risk and program_eligible have no reader

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
