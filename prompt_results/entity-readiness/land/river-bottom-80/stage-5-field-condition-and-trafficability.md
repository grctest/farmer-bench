# Stage 5 — Field condition and trafficability (`river_bottom_80`)

Verdict: **Fully functional** [source-verified].

- `isTrafficable`/`soilTrafficabilityReason` gate work at 0.85 available-water fraction; `updateSoilWithFlux` persists water/nutrients; `erosionLossKgHaPerYear` and `phosphorusPotassiumRunoffKgHa` price loss; frost-pocket/hail microclimate is read.
- Flood-exposed A ground uses the same gates; `get_field_status` publishes condition.
- Trace: `src/farmbench/engine/soil.ts`, `tools/registry/observability.ts#get_field_status`.
