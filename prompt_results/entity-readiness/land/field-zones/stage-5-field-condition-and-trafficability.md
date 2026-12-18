# Stage 5 — Field condition and trafficability (zoned ground)

**Verdict: Fully functional** [source-verified], with one unwired helper noted below.

The best case (dry, trafficable, drained) and worst case (waterlogged above `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`, crusted, compacted, stony) are live. `soil.ts#isTrafficable:684`, `#soilTrafficabilityReason:466`, `waterStress:673`, `updateSoilWithFlux:521`, `erosionLossKgHaPerYear:1246` and `phosphorusPotassiumRunoffKgHa:1435` are all called in production. `get_field_status` publishes `trafficabilityReason` (`observability.ts:639,2510`), water stress (`:910-940`) and frost-pocket offset (`:896` via `weather.ts#frostPocketOffsetForProfile`); hail severity is published from stand damage (`observability.ts:706-710,2773-2776`).

## Evidence matrix

| Claim | Source symbol | Live caller / gate | Evidence class |
|---|---|---|---|
| Trafficability gate before work | `soil.ts#isTrafficable:684`, `#soilTrafficabilityReason:466`, constant `:404` | `registry-work-orders.ts:1061`, `registry-work-order-planting.ts:886,1840`, `coop-system.ts:1040,1271-1272`, `hire-contractor.ts:318-319`, `machinery-system.ts:199,300` | source-verified |
| Live water stress (soil.ts path) | `soil.ts#waterStress:673` | `agronomy.ts:1949`, `automation.ts:599`, `observability.ts:912-940`; distinct `yield.ts#waterStressFactor` is the advisory alias | source-verified |
| Soil water flux | `soil.ts#updateSoilWithFlux:521` | `agronomy-field-weather.ts:319-326` (quarter-day flux, sole writer of tile drainage to soil water) | source-verified |
| Erosion / P-K runoff | `soil.ts#erosionLossKgHaPerYear:1246`, `#phosphorusPotassiumRunoffKgHa:1435` | `agronomy.ts:1509`, `observe-views.ts:448,3594` | source-verified |
| Frost-pocket / hail microclimate read + published | `weather.ts#frostPocketOffsetForProfile:819`, `crop-zones.ts#activeEventSeverity:1693`, `#HAIL_EVENT_INTENSITY:1711`, `#dynamicWaterFilledPoreSpace:1718`, `#floweringHeatGroup:1744` | `agronomy-field-weather.ts:142`, `agronomy.ts:1769-1788,1905-1910`, `crop-operations.ts:457`, `observe-views.ts:3207`, `observability.ts:896` | source-verified |
| `crop-zones.ts#microclimateForField` | `:1731` | no caller outside its definition (grep over `src/**/*.ts`) | source-verified (unwired helper) |

## Complete trace

- **Public tool + schema.** `get_field_status` with `fieldId`/`field_ids`, `include_zones`, paging; planting/tillage/contractor tools carry their own acre/equipment schemas but no caller-supplied trafficability override is honored (`registry-work-orders.ts:1061` gates on `isTrafficable(field.soil) || trafficOverride`, where the override is engine-derived).
- **Registration + availability.** Observability and work-order entries in `TOOL_REGISTRY` (`registry.ts:136`, `:844`); `availableToolsForState` (`:1054`) applies phase/prerequisite/domain gates.
- **Handler.** `getFieldStatus.invoke` builds the field row with trafficability, water stress, frost/hail fields (`:639,896,910-940`).
- **Engine mutation.** None in the read; agronomy tick mutates soil via flux and stamps stress/quality into stands; planting/termination work orders are refused or queued on trafficability.
- **Scheduler/Night caller.** `agronomy.ts` per-tick quality and kill gates; `agronomy-field-weather.ts` quarter-day weather/flux pass; `automation.ts:599` moisture projection.
- **Persisted state + invariants.** `FieldState.soil`, `compaction`, `deepCompaction`, `stoneLoad`, `cropStand` stress telemetry; `assertStateInvariants` (`state/invariants.ts:127`) and zone/grid checks.
- **Observation/alert.** `get_field_status` row; `observe-alerts.ts` irrigation/ET-deficit alerts (`:1612-1630`) and nutrient bands (`:3589`).
- **Ledger/NAV.** Soil condition feeds `environmentalQualityBreakdown` (stage 4); trafficability failures change work timing and therefore yield/quality, not a direct cash posting.
- **Exact source symbol set.** `soil.ts:404,466,521,673,684,733,818,1015,1246,1435`; `observability.ts:639,706-710,896,910-940,2510,2773-2776`; `agronomy.ts:1459,1509,1769-1788,1905-1910,1949,2019`; `agronomy-field-weather.ts:142,319-329`; `crop-zones.ts:1693,1711,1718,1731,1744`; `weather.ts:819`.

**Finding ZONE-G (Low):** `crop-zones.ts#microclimateForField` is exported with no live caller even though its constituent helpers are live; delete it or wire it into the zone briefing. See `findings-and-fixes.md`.
