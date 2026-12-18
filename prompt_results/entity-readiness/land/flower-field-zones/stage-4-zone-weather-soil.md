# Stage 4 — Zone weather, soil and trafficability

**Verdict: Partially functional** (source-verified). Finding **FFZ-03 (High)** — per-zone weather does not exist; all zones of a field share one tMin/tMax, hail, pond and WFPS reading.

## Gates

| Gate | Result |
|---|---|
| Exposed | Field weather profile via `weather.ts#fieldWeatherProfileForField`/`microclimateForField`; zone soil water in `get_observation` per-zone block. |
| Reachable | `setFieldMicroclimate` persists an optional field location; scenario `coherentMicroclimateIdentityEnabled` attaches an identity-based centroid — both field-scoped. |
| Executed | `advanceZoneTick` applies frost/drown/hail/heat kill gates and thermal GDD per zone from the inputs the field-level caller supplies. |
| Effective | Kill gates fail a zone (`stage:'failed'`, `standStatus:'failed'`) and flowering heat lowers grade through `FLOWERING_HEAT_RULES`; all zones of a field see the same weather inputs. |
| Observable/recoverable | Per-zone `soilWaterMm`/`status` in `get_observation`; field `trafficable` gate returns `FIELD_NOT_TRAFFICABLE`. |
| Settled/durable | Kill stamps persisted on zone stand; no per-zone weather seam to snapshot. |
| Repeatable | Deterministic field-level weather; no zone-level draw exists. |

## Evidence matrix

| Claim | Exact symbol | Class |
|---|---|---|
| Microclimate is field-only | `crop-zones.ts#microclimateForField` (1731–1740): explicit field profile or `{locationM: fieldLocationFromId(field.id)}`, no zone parameter | source-verified |
| Live caller shares weather across zones | `agronomy.ts:2114–2164`: `localWeather.tMinC/tMaxC`, `wfpsByField.get(field.id)`, `pondDepthByField.get(field.id)`, `hailIntensityByField.get(field.id)`, field-level `gddScale` into `advanceAllZones` | source-verified |
| WFPS from field soil | `crop-zones.ts#dynamicWaterFilledPoreSpace` (1718–1728) | source-verified |
| Flower heat routed to calibrated rule | `#floweringHeatGroup` (1744–1780) maps both flower ids into `FLOWERING_HEAT_RULES` | source-verified |
| Hail severity bands | `#HAIL_EVENT_INTENSITY` (1711–1715) low 0.45 / medium 0.7 / high 1 | source-verified |
| Per-zone yield potential reaches rollup | `field-zones.ts#fieldZonesYieldFactor` (175–190) | source-verified |
| Scalar rollup preserves raw zones | `field-zones.ts#rollupZoneScalars` (254–296) weighted means; `describeFieldZones` (528–565) keeps per-zone objects | source-verified |

## Complete trace

- **Public tool/action + schema:** `setFieldMicroclimate` (quotes registry) stores a field `locationM`; `get_field_status`/`get_observation` publish field weather and per-zone soil water.
- **Registration/availability:** field weather reads phase `'*'`; microclimate setter in quotes group.
- **Handler:** `weather.ts#weatherForField`/`#fieldWeatherProfileForField` resolve field weather; agronomy tick consumes it.
- **Engine mutation:** `advanceZoneTick` evaluates `evaluateCropKillGates` with frostMin/wfps/pond/hail/heat inputs from the field-level caller; kills stamp the zone stand.
- **Scheduler/Night:** agronomy tick calls `advanceAllZones` with identical weather for all zones; Night closing uses field-level soil fluxes.
- **Persisted state/invariants:** zone `frostDamagePct`/`hailDamagePct`/`floweringHotDays` on stand; field `microclimate` profile optional.
- **Observation/alert:** `buildObservation` per-zone soil water and status; field decision projection for trafficability.
- **Ledger/NAV:** kill writes down zoned growing-crop value through `zoneGrowingLines`.
- **Exact source symbols:** `crop-zones.ts#microclimateForField/#dynamicWaterFilledPoreSpace/#floweringHeatGroup/#HAIL_EVENT_INTENSITY`; `agronomy.ts` zone-advance call; `field-zones.ts#fieldZonesYieldFactor/#rollupZoneScalars`.
- **Evidence class:** source-verified. No per-zone weather probe possible (no seam exists).
