# Stage 1 - Orientation

Does `get_field_status` expose current compaction, soil moisture and trafficability before an operation is committed?

## Verdict: Fully functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Tool registered | `get_field_status` in observe domain | `src/farmbench/tools/registry/observability.ts:457-465` | source-verified |
| Compaction disclosed | `FieldObservation.compaction` | `src/farmbench/engine/observe.ts:855` | source-verified |
| Soil moisture disclosed | `soilWaterMm`, `waterFilledPoreSpace`, `pondDepthMm` | `src/farmbench/engine/observe.ts:813,868-869` | source-verified |
| Trafficability disclosed | `trafficable`, `trafficabilityReason`, as-of stamp | `src/farmbench/engine/observe.ts:808-812,879` | source-verified |
| Per-zone truth | zone soil summary (water/saturation/compaction) | `src/farmbench/engine/field-zones.ts:226-235` | source-verified |
| Pagination / batch bound | cursor pages at 25 items | `src/farmbench/tools/registry/observability.ts:465-479` | source-verified |

## Per-stage trace

- **Tool / schema:** `get_field_status` (`observe` domain, phase `*`) returns paginated per-field rows with an optional zone breakdown; `include_zones` adds zone rows.
- **Registration / availability:** registered in `observabilityToolEntries` at `observability.ts:457`. Available every phase, no work order required.
- **Handler:** `invoke` validates the cursor/limit (`pagingError`) then projects `buildObservation` field rows.
- **Engine mutation:** none - read-only.
- **Scheduler / Night caller:** not applicable; the agronomy Night pass writes `field.trafficable` (`agronomy.ts:1412-1506`) and the readout reports the source tick/as-of so the agent can see staleness.
- **Persisted state / invariants:** reads `field.compaction`, `field.soil.waterMm`, `field.soil.saturation`, `field.trafficable`, `field.waterFilledPoreSpace`.
- **Observation / alert:** the same row carries `trafficabilityReason` from `soilTrafficabilityReason` and `waterFilledPoreSpace`, so a wet-window decision is informed before ordering.
- **Ledger / NAV:** none at this stage.

## Notes

The readout publishes exactly the three quantities the lens needs before committing a pass. No gap found.
