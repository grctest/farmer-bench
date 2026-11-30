# Stage 05 — Field condition and trafficability

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `isTrafficable` / `soilTrafficabilityReason` | `engine/soil.ts`; published at `observability.ts:570` | source-verified |
| Live `waterStress` path | `engine/soil.ts` (used by `agronomy.ts` daily update) | source-verified |
| `updateSoilWithFlux`, erosion / runoff | `observability.ts:606` publishes `erosionLossKgHa`; `engine/soil.ts` | source-verified |
| Frost-pocket / hail microclimate | `engine/weather.ts#weatherForField`, `agronomy-field-weather.ts` | source-verified |
| Published in `get_field_status` | `observability.ts:570,606` | source-verified |

**Trace:** weather + soil → work-window / field gate → field status observation → accept/refuse work. Conditions are read before commitment and are disclosed to the agent.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `soil.ts#slopePctForField / #coverFractionForField / #runoffForField / #nitrateLeachingKgHa`, `water-rights.ts#withFieldSetbacks`. No dispatcher probe, live provider, `bun test` or full suite was run.
