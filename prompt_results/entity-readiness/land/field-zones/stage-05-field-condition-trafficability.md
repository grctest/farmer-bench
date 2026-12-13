# Stage 5 - Field condition and trafficability

**Stage question:** Are trafficability, water stress, soil-water flux, erosion/runoff and the frost/hail microclimate read before work is committed and published in `get_field_status` for a zoned field?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Trafficability from available water (0.85), frost and compaction | `src/farmbench/engine/soil.ts#isTrafficable` (677), `#soilTrafficabilityReason` (464), `#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (402) | source-verified | confirmed |
| Work-order validation refuses non-trafficable ground unless overridden | `src/farmbench/tools/registry-work-orders.ts` (656) | source-verified | confirmed |
| Water stress is live in agronomy, automation and the soil report | `#waterStress` (667-675); `agronomy.ts` (1903), `automation.ts` (550), `observability.ts` (914) | source-verified | confirmed |
| Quarter-day soil flux is the sole soil-water writer | `#updateSoilWithFlux` (518); `src/farmbench/engine/agronomy-field-weather.ts` (321-328) | source-verified | confirmed |
| Erosion and P/K runoff read persisted soil and residue | `#erosionLossKgHaPerYear` (1232), `#phosphorusPotassiumRunoffKgHa` (1420), `#runoffForField` (1379); callers `agronomy.ts` (1481), `observe-views.ts` (2997), `agronomy-field-weather.ts` (358) | source-verified | confirmed |
| Frost-pocket and hail damage read the field microclimate | `agronomy-field-weather.ts` (146); `weather.ts#frostPocketOffsetForProfile` (772), `#hailDamageForField` (1602) | source-verified | confirmed |
| `get_field_status` publishes the condition readouts | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (590-591, 639-641, 677-714) | source-verified | confirmed |

## Trace

Weather → microclimate/frost offset → drainage → `updateSoilWithFlux` → runoff → ponding; work-order creation consults `isTrafficable`; `get_field_status` projects trafficable, reason, WFPS, erosion, crust, hail/frost damage.

## Gaps

- None source-verified. Trafficability is field-level (from `field.soil`); per-zone soil is not consulted by the work gate, which is part of FZ-02's operational-only scope.
