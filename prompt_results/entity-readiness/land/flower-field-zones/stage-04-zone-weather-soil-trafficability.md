# Stage 4 - Zone weather, soil and trafficability

**Stage question:** Does each zone get its own frost/hail/heat/soil outcome across cuts, can a wet or frozen zone block a cut while another proceeds, and do per-zone differences reach observation instead of being averaged?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (shared weather, no quality bundle) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Per-zone soil exists and feeds zone plots | `src/farmbench/engine/crop-zone-commit.ts#toZonePlots` (1518-1537); `field-zones.ts#createFieldZones` (513-518) | source-verified | confirmed |
| Microclimate is per field, not per zone | `src/farmbench/engine/crop-zones.ts#microclimateForField` (1746-1756) | source-verified | confirmed |
| All zones receive one weather stream and one field WFPS/pond/hail/frost input | `src/farmbench/engine/agronomy.ts` (2060-2120); `crop-zones.ts#advanceAllZones` (863-890) | source-verified | **FFZ-03** |
| Zone advancement omits the `quality` bundle; each defaults to 1 | `agronomy.ts` (2078-2120); `crop-zones.ts#advanceZoneTick` (751-790) | source-verified | **FFZ-02** |
| Heat group routes both flower ids to the calibrated flowering-heat rule | `crop-zones.ts#floweringHeatGroup` (1758-...); `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` | source-verified | confirmed |
| Hail intensity constants and dynamic WFPS helpers exist | `#HAIL_EVENT_INTENSITY` (1726-...), `#dynamicWaterFilledPoreSpace` (1733-1745) | source-verified | confirmed |
| Zone rows are published per zone without averaging | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (551-559); `field-zones.ts#rollupZoneScalars` (253-295) | source-verified | confirmed |
| Trafficability gate reads the field soil | `src/farmbench/engine/soil.ts#isTrafficable` (677); `src/farmbench/tools/registry-work-orders.ts` (656) | source-verified | confirmed |

## Trace

Night agronomy → field weather resolved once → `advanceAllZones` with the same tMin/tMax/frost/hail/WFPS for every zone → per-zone kill/thermal quality → zone stage. Soil differs per zone but weather does not.

## Gaps

- **FFZ-02:** zoned stands don't accrue water/nutrient/pest/physical/management quality.
- **FFZ-03:** no per-zone weather.
