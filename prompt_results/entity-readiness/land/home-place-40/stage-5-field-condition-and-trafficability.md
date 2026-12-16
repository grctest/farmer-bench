# Stage 5 — Field condition and trafficability (`home_place_40`)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Trafficability gate | `isTrafficable`/`soilTrafficabilityReason`; `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` | Pass |
| Water stress | Live `soil.ts` path feeds stand water stress | Pass |
| Flux update | `updateSoilWithFlux` persists water/nutrient changes per tick | Pass |
| Erosion/runoff | `erosionLossKgHaPerYear`, `phosphorusPotassiumRunoffKgHa` | Pass |
| Microclimate | Frost-pocket and hail fields are read before work and published | Pass |
| Visibility | `get_field_status` publishes condition | Pass |

Trace: `src/farmbench/engine/soil.ts`; `tools/registry/observability.ts#get_field_status`. No finding.
