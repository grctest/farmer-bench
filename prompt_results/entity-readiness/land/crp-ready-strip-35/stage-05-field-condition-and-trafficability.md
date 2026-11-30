# Stage — Field condition and trafficability — CRP-ready strip 35 — Fully functional

Audited against current `src/` for entity `crp_ready_strip_35`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| isTrafficable / soilTrafficabilityReason live | SV | `soil.ts#isTrafficable/#soilTrafficabilityReason` | PASS |
| waterStress live soil path | SV | `soil.ts#waterStress; waterStressCropIdFor aliases not extended to flowers` | PASS |
| updateSoilWithFlux / erosion / P-K runoff live | SV | `soil.ts#updateSoilWithFlux; erosionLossKgHaPerYear; phosphorusPotassiumRunoffKgHa` | PASS |
| Threshold 0.85 and microclimate published | SV | `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION; observe-views.ts frost/hail slices` | PASS |

## Complete trace

- **Tool**: `get_field_status` plus work-order actions gated by trafficability.
- **Schema**: Read schema admits fieldId; work orders admit date/duration and override only where allowed.
- **Availability**: `availableToolsForState` withholds field work when `isTrafficable` is false unless a priced override is published.
- **Handler**: `soilTrafficabilityReason` supplies the specific refusal code; `updateSoilWithFlux` recomputes water after weather/tile effects.
- **Mutation**: Soil water and trafficability flags persist; erosion/runoff write to soil nutrient pools.
- **Night**: Weather and tile-drainage Night effects update soil water before work is committed.
- **State**: FieldState.soil and drainage persist; invariants cover state shape, not trafficability decisions.
- **Observation**: trafficabilityReason, waterFilledPoreSpace, erosionLossKgHa and microclimate notes published in get_field_status.
- **Ledger**: Traffic override is priced where allowed; no free mud work is posted.

## Open findings for this stage

- No open finding: every applicable gate passes in current source (source-verified).

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `soil.ts#slopePctForField / #coverFractionForField / #runoffForField / #nitrateLeachingKgHa`, `water-rights.ts#withFieldSetbacks`. No dispatcher probe, live provider, `bun test` or full suite was run.
